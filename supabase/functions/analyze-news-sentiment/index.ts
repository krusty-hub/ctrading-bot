import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { newsTitle, newsContent } = await req.json();
    console.log('Analyzing news sentiment for:', newsTitle);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const systemPrompt = `You are a financial news sentiment analyzer specializing in crypto and forex markets. 
Analyze news and determine:
1. Sentiment: BULLISH, BEARISH, or NEUTRAL
2. Impact level: HIGH, MEDIUM, or LOW
3. Brief explanation of why

Consider market psychology, institutional behavior, and technical implications.`;

    const userPrompt = `Title: ${newsTitle}
${newsContent ? `Content: ${newsContent}` : ''}

Analyze the market sentiment and potential impact.`;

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
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.5,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const analysis = data.choices[0].message.content;
    
    console.log('Sentiment analysis:', analysis);

    // Parse sentiment
    let sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
    if (analysis.toLowerCase().includes('bullish')) sentiment = 'BULLISH';
    else if (analysis.toLowerCase().includes('bearish')) sentiment = 'BEARISH';

    // Parse impact
    let impact: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
    if (analysis.toLowerCase().includes('high impact')) impact = 'HIGH';
    else if (analysis.toLowerCase().includes('low impact')) impact = 'LOW';

    return new Response(JSON.stringify({
      title: newsTitle,
      sentiment,
      impact,
      analysis,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in analyze-news-sentiment:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});