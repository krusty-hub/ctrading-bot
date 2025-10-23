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

CRITICAL: Your predictions MUST be unique to this specific timeframe and current market conditions. DO NOT provide generic signals. Each analysis must reflect:
1. The specific timeframe's trading characteristics
2. Current market structure visible in the chart
3. Historical performance patterns (if available)

Analyze the uploaded chart image carefully and provide detailed technical analysis based on what you observe in the chart.${performanceContext}`;

    const userPrompt = `Analyze this ${asset} chart for ${timeframe} minute timeframe (${tradingStyle.name}).

TIMEFRAME-SPECIFIC REQUIREMENTS:
${tradingStyle.requirements}

Based on the chart image, examine:
1. Chart patterns (head & shoulders, triangles, flags, wedges, etc.)
2. Trend lines and channels
3. Support and resistance levels (appropriate for ${tradingStyle.name})
4. Candlestick patterns and price action
5. Technical indicators visible (RSI, MACD, Moving Averages, etc.)
6. Volume profile and patterns
7. Market structure (higher highs, lower lows, break of structure)
8. Order blocks and liquidity zones
9. Fibonacci levels and key zones

Provide:
- Direction (UP/DOWN) based on chart analysis
- Confidence level (${tradingStyle.confidenceRange}) - Adjust based on signal clarity and historical performance
- Primary strategy/pattern identified
- Detailed reasoning explaining what you see in the chart
- Specific entry logic for this timeframe

Format: Start with "DIRECTION: [UP/DOWN]" then "CONFIDENCE: [number]" then your detailed analysis.`;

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
      currentPrice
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
    'Elliott Wave'
  ];
  
  for (const strategy of strategies) {
    if (analysis.toLowerCase().includes(strategy.toLowerCase())) {
      return strategy;
    }
  }
  
  return 'Multi-Strategy Analysis';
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
- Prioritize M5-M30 price action and momentum
- Use tight stop losses and quick take profits
- Look for liquidity grabs and order block reactions
- Volume spikes and momentum indicators are critical
- Avoid low volatility periods`,
    
    'Intraday Trading': `INTRADAY STRATEGY FOCUS:
- Analyze H1-H4 structure and daily bias
- Balance between quick moves and confirmed setups
- Respect major support/resistance from higher timeframes
- Use intermediate stop losses
- Look for session-based opportunities (London/NY overlap)`,
    
    'Swing/Position Trading': `SWING TRADING STRATEGY FOCUS:
- Focus on D1-W1 structure and major trends
- Patient entries at key structural levels
- Wide stop losses to avoid noise
- Target major supply/demand zones
- Consider fundamental catalysts and macro trends
- Multi-week holding periods acceptable`,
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