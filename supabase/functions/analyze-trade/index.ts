import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { asset, timeframe, chartImage } = await req.json();
    console.log('Analyzing trade for:', asset, 'Timeframe:', timeframe);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    if (!chartImage) {
      throw new Error('Chart image is required for analysis');
    }

    // Initialize Supabase client to fetch historical performance
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch historical performance for this asset and timeframe
    const { data: performanceData } = await supabase
      .from('prediction_performance')
      .select('*')
      .eq('asset', asset)
      .eq('timeframe', timeframe)
      .single();

    console.log('Historical performance:', performanceData);

    // Determine trading style based on timeframe
    const tradingStyle = getTradingStyle(timeframe);
    const strategyContext = getStrategyContext(tradingStyle);
    
    // Build performance context if available
    let performanceContext = '';
    if (performanceData && performanceData.total_predictions > 5) {
      const winRate = performanceData.win_rate || 0;
      performanceContext = `\n\nHISTORICAL PERFORMANCE CONTEXT:
- This ${asset} pair on ${timeframe}min timeframe has ${performanceData.total_predictions} historical predictions
- Win rate: ${winRate}%
- Average confidence: ${performanceData.avg_confidence}%
- Recent ${performanceData.direction} bias has ${performanceData.wins} wins vs ${performanceData.losses} losses
${winRate < 50 ? '- Consider being MORE CONSERVATIVE due to lower historical accuracy' : ''}
${winRate > 70 ? '- Historical data shows strong reliability on this pair/timeframe' : ''}`;
    }

    // Advanced trading analysis prompt with timeframe-specific strategy
    const systemPrompt = `You are an elite crypto/Forex trading AI specializing in ${tradingStyle.name} with expertise in:
- Smart Money Concepts (SMC)
- Inner Circle Trader (ICT) methodology
- Technical Analysis (RSI, MACD, Fibonacci, Bollinger Bands)
- Volume Profile Analysis
- Order Block Theory
- Liquidity Analysis
- Market Structure
- Supply & Demand Zones
- Price Action Trading
- Elliott Wave Theory

${strategyContext}

CRITICAL ANALYSIS REQUIREMENTS:
1. TIMEFRAME ACCURACY: Analyze ONLY the ${timeframe}-minute timeframe shown in the chart. Do not reference or merge data from other timeframes.
2. DUAL DIRECTION ANALYSIS: You MUST evaluate BOTH bullish (LONG/UP) and bearish (SHORT/DOWN) scenarios before selecting a direction. Never have a directional bias.
3. CHART-SPECIFIC: Base your prediction solely on the uploaded chart image's current structure, patterns, and indicators visible.
4. NO GENERIC SIGNALS: Each prediction must be unique to this specific chart state and timeframe characteristics.
5. HISTORICAL CONTEXT: Consider the historical performance data provided to calibrate confidence.${performanceContext}

DECISION PROCESS:
Step 1: Analyze bullish evidence (support levels, buy signals, upward momentum)
Step 2: Analyze bearish evidence (resistance levels, sell signals, downward momentum)
Step 3: Compare probabilities and select the higher-probability direction
Step 4: Assign confidence based on signal clarity and setup quality`;

    const userPrompt = `Analyze this ${asset} chart for the EXACT ${timeframe}-minute timeframe (${tradingStyle.name}).

MANDATORY ANALYSIS STEPS:

1. BULLISH CASE (LONG/BUY):
   - What support levels are visible?
   - Are there bullish patterns (higher lows, breakouts, reversal signals)?
   - What indicators favor an upward move?
   - What is the probability of price moving UP?

2. BEARISH CASE (SHORT/SELL):
   - What resistance levels are visible?
   - Are there bearish patterns (lower highs, breakdowns, reversal signals)?
   - What indicators favor a downward move?
   - What is the probability of price moving DOWN?

3. CHART STRUCTURE ANALYSIS:
   - Current trend on THIS ${timeframe}m timeframe
   - Recent price action and momentum
   - Key support/resistance levels for this specific timeframe
   - Chart patterns visible (head & shoulders, triangles, flags, wedges)
   - Candlestick patterns
   - Technical indicators (RSI, MACD, Moving Averages, Bollinger Bands)
   - Volume profile and patterns
   - Market structure (HH/HL for uptrend, LH/LL for downtrend)
   - Order blocks and liquidity zones
   - Fibonacci levels and key zones

4. FINAL DECISION:
   - Compare bullish vs bearish probabilities
   - Select the HIGHER PROBABILITY direction (UP or DOWN)
   - Confidence level (${tradingStyle.confidenceRange}) based on:
     * Setup clarity and strength
     * Confluence of signals
     * Historical performance (if available)
     * Risk/reward quality

TIMEFRAME-SPECIFIC REQUIREMENTS:
${tradingStyle.requirements}

REQUIRED OUTPUT FORMAT:
DIRECTION: [UP/DOWN]
CONFIDENCE: [number between ${tradingStyle.confidenceRange}]
STRATEGY: [Primary strategy/pattern identified]
EXPECTED_DURATION: [e.g., "30-90 minutes scalp" or "4-8 hours intraday" or "2-5 days swing"]

ANALYSIS:
[Detailed explanation of:
 - What you see in the chart
 - Why you chose this direction over the opposite
 - Bullish vs bearish evidence comparison
 - Entry logic specific to this ${timeframe}m timeframe
 - Key levels and zones visible in the chart]`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { 
            role: 'user', 
            content: [
              { type: 'text', text: userPrompt },
              { type: 'image_url', image_url: { url: chartImage } }
            ]
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const analysis = data.choices[0].message.content;
    
    console.log('AI Analysis:', analysis);

    // Fetch current price for the asset
    const currentPrice = await getCurrentPrice(asset);
    
    // Parse the AI response to extract structured data
    let direction: 'UP' | 'DOWN' = 'UP';
    let confidence = 75;

    // Extract direction
    const directionMatch = analysis.match(/DIRECTION:\s*(UP|DOWN)/i);
    if (directionMatch) {
      direction = directionMatch[1].toUpperCase() as 'UP' | 'DOWN';
    } else {
      // Fallback parsing
      direction = analysis.toLowerCase().includes('down') || analysis.toLowerCase().includes('sell') ? 'DOWN' : 'UP';
    }

    // Extract confidence
    const confidenceMatch = analysis.match(/CONFIDENCE:\s*(\d+)/i);
    if (confidenceMatch) {
      confidence = parseInt(confidenceMatch[1]);
    } else {
      // Fallback to random confidence
      confidence = Math.floor(Math.random() * 15) + 80;
    }
    
    // Calculate entry, take profit, and stop loss
    const { entryPrice, takeProfit, stopLoss } = calculateTradeLevels(
      currentPrice,
      direction,
      confidence,
      timeframe
    );

    // Extract expected duration from AI analysis
    const expectedDuration = extractExpectedDuration(analysis, timeframe);
    
    const prediction = {
      asset,
      timeframe: `${timeframe} minutes`,
      direction,
      confidence,
      strategy: extractStrategy(analysis),
      analysis: analysis,
      timestamp: new Date().toISOString(),
      riskLevel: calculateRisk(timeframe),
      entryPrice,
      takeProfit,
      stopLoss,
      currentPrice,
      expectedDuration
    };

    return new Response(JSON.stringify(prediction), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in analyze-trade:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

function extractStrategy(analysis: string): string {
  // Extract from STRATEGY: line first
  const strategyMatch = analysis.match(/STRATEGY:\s*([^\n]+)/i);
  if (strategyMatch) {
    return strategyMatch[1].trim();
  }
  
  const strategies = [
    'Smart Money Concepts',
    'ICT Trading',
    'Technical Analysis',
    'Order Block Theory',
    'Volume Profile',
    'Price Action',
    'Fibonacci Retracement',
    'RSI Divergence',
    'MACD Crossover',
    'Elliott Wave',
    'Trend Continuation',
    'Breakout',
    'Reversal',
    'Liquidity Sweep'
  ];
  
  for (const strategy of strategies) {
    if (analysis.toLowerCase().includes(strategy.toLowerCase())) {
      return strategy;
    }
  }
  
  return 'Multi-Strategy Analysis';
}

function extractExpectedDuration(analysis: string, timeframe: number): string {
  // Try to extract from EXPECTED_DURATION: line first
  const durationMatch = analysis.match(/EXPECTED_DURATION:\s*([^\n]+)/i);
  if (durationMatch) {
    return durationMatch[1].trim();
  }
  
  // Fallback based on timeframe
  if (timeframe <= 15) {
    return '30-90 minutes (scalp)';
  } else if (timeframe <= 60) {
    return '2-6 hours (intraday)';
  } else if (timeframe <= 240) {
    return '4-12 hours (intraday)';
  } else {
    return '1-5 days (swing)';
  }
}

function calculateRisk(timeframe: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (timeframe <= 15) return 'HIGH';
  if (timeframe <= 60) return 'MEDIUM';
  return 'LOW';
}

function getTradingStyle(timeframe: number) {
  if (timeframe <= 30) {
    return {
      name: 'Scalping',
      confidenceRange: '65-85%',
      requirements: `- Focus on quick entries/exits (minutes to 1-2 hours max)
- Look for clear momentum and volume confirmation
- Tight stop losses (0.5-1.5% risk)
- Quick profit targets (1:1.5 to 1:2 risk/reward)
- Prioritize high probability setups with strong confirmation
- Avoid choppy/ranging markets`,
    };
  } else if (timeframe <= 240) {
    return {
      name: 'Intraday Trading',
      confidenceRange: '70-90%',
      requirements: `- Medium-term trades (hours to 1 day)
- Analyze 4H and daily structure for context
- Moderate stop losses (1-2.5% risk)
- Target 1:2 to 1:3 risk/reward ratios
- Consider key support/resistance zones
- Look for trend continuation or reversal patterns`,
    };
  } else {
    return {
      name: 'Swing/Position Trading',
      confidenceRange: '75-95%',
      requirements: `- Long-term setups (days to weeks)
- Analyze weekly and monthly charts for major structure
- Wider stop losses (2-4% risk)
- Target 1:3 to 1:5+ risk/reward ratios
- Focus on major trend following or macro reversals
- Patient entry at key structural levels`,
    };
  }
}

function getStrategyContext(tradingStyle: { name: string }) {
  const contexts: Record<string, string> = {
    'Scalping': `SCALPING STRATEGY FOCUS:
- Timeframe: M5-M30 only (do NOT reference H1, H4, or D1)
- Duration: 30 mins to 2 hours maximum
- Entry: Quick momentum plays, liquidity grabs, order block reactions
- Stop Loss: Very tight (0.5-1.5% of entry)
- Take Profit: Quick targets (1:1.5 to 1:2 R:R)
- Volume: Critical - must see volume confirmation
- Avoid: Choppy markets, low volatility periods, ranging conditions
- Direction: Must analyze BOTH long and short setups - choose highest probability for THIS candle pattern`,
    
    'Intraday Trading': `INTRADAY STRATEGY FOCUS:
- Timeframe: H1-H4 only (can reference D1 for context but trade the H1-H4)
- Duration: 2-12 hours
- Entry: Confirmed breakouts, trend continuations, key level reactions
- Stop Loss: Moderate (1-2.5% of entry)
- Take Profit: 1:2 to 1:3 R:R
- Structure: Respect major S/R from daily but execute on hourly
- Sessions: Consider London/NY session overlaps for volatility
- Direction: Evaluate both bullish and bearish scenarios - select based on structure and momentum`,
    
    'Swing/Position Trading': `SWING TRADING STRATEGY FOCUS:
- Timeframe: D1-W1 (daily to weekly charts)
- Duration: 1-5 days or longer
- Entry: Major structural levels, trend following, macro reversals
- Stop Loss: Wide (2-4% of entry) to avoid intraday noise
- Take Profit: Large targets (1:3 to 1:5+ R:R)
- Structure: Focus on weekly/monthly key zones
- Fundamentals: Consider macro trends and major news events
- Direction: Analyze long-term bullish vs bearish bias - avoid short-term noise`,
  };
  
  return contexts[tradingStyle.name] || contexts['Intraday Trading'];
}

async function getCurrentPrice(asset: string): Promise<number> {
  try {
    // Extract base currency from trading pair
    const baseCurrency = asset.split('/')[0];
    
    // Map common crypto symbols to CoinGecko IDs
    const cryptoMap: Record<string, string> = {
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'BNB': 'binancecoin',
      'SOL': 'solana',
      'XRP': 'ripple',
      'ADA': 'cardano',
      'DOGE': 'dogecoin',
      'DOT': 'polkadot',
      'MATIC': 'matic-network',
      'LTC': 'litecoin'
    };
    
    // Forex pairs - use approximate values
    const forexPrices: Record<string, number> = {
      'EUR': 1.08,
      'GBP': 1.27,
      'JPY': 0.0067,
      'XAU': 2650, // Gold
      'XAG': 31.50  // Silver
    };
    
    // Check if it's a crypto pair
    if (cryptoMap[baseCurrency]) {
      const coinId = cryptoMap[baseCurrency];
      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd`
      );
      
      if (response.ok) {
        const data = await response.json();
        return data[coinId]?.usd || 0;
      }
    }
    
    // Check if it's a forex pair
    if (forexPrices[baseCurrency]) {
      return forexPrices[baseCurrency];
    }
    
    // Default fallback
    return 0;
  } catch (error) {
    console.error('Error fetching current price:', error);
    return 0;
  }
}

function calculateTradeLevels(
  currentPrice: number,
  direction: 'UP' | 'DOWN',
  confidence: number,
  timeframe: number
) {
  // Risk management parameters
  const riskPercent = timeframe <= 15 ? 0.015 : timeframe <= 60 ? 0.01 : 0.008; // 1.5%, 1%, 0.8%
  const rewardRatio = confidence >= 90 ? 3 : confidence >= 85 ? 2.5 : 2; // Risk:Reward ratio
  
  let entryPrice = currentPrice;
  let stopLoss = 0;
  let takeProfit = 0;
  
  if (direction === 'UP') {
    // For long positions
    stopLoss = entryPrice * (1 - riskPercent);
    const riskAmount = entryPrice - stopLoss;
    takeProfit = entryPrice + (riskAmount * rewardRatio);
  } else {
    // For short positions
    stopLoss = entryPrice * (1 + riskPercent);
    const riskAmount = stopLoss - entryPrice;
    takeProfit = entryPrice - (riskAmount * rewardRatio);
  }
  
  return {
    entryPrice: parseFloat(entryPrice.toFixed(2)),
    takeProfit: parseFloat(takeProfit.toFixed(2)),
    stopLoss: parseFloat(stopLoss.toFixed(2))
  };
}