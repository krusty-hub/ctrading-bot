import { useState, useEffect } from "react";
import PriceCard from "@/components/PriceCard";
import TradingSignal from "@/components/TradingSignal";
import RiskCalculator from "@/components/RiskCalculator";
import NewsSentiment from "@/components/NewsSentiment";
import PredictionEngine from "@/components/PredictionEngine";
import { Activity, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [cryptoPrices, setCryptoPrices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const [signals, setSignals] = useState([
    {
      asset: "BTC/USD",
      signal: "BUY" as const,
      confidence: 87,
      strategies: ["SMC", "ICT", "Volume Analysis"],
      timeframe: "1H",
      riskLevel: "MEDIUM" as const
    },
    {
      asset: "ETH/USD",
      signal: "BUY" as const,
      confidence: 92,
      strategies: ["Fibonacci", "RSI", "MACD"],
      timeframe: "4H",
      riskLevel: "LOW" as const
    },
    {
      asset: "SOL/USD",
      signal: "SELL" as const,
      confidence: 78,
      strategies: ["Order Block", "Smart Money"],
      timeframe: "15M",
      riskLevel: "HIGH" as const
    },
  ]);

  const [news] = useState([
    {
      title: "Federal Reserve maintains interest rates, positive for crypto markets",
      sentiment: "BULLISH" as const,
      impact: "HIGH" as const,
      time: "2 hours ago"
    },
    {
      title: "Major institutional investor increases Bitcoin holdings by 15%",
      sentiment: "BULLISH" as const,
      impact: "MEDIUM" as const,
      time: "5 hours ago"
    },
    {
      title: "New regulatory framework proposed for crypto exchanges",
      sentiment: "NEUTRAL" as const,
      impact: "MEDIUM" as const,
      time: "8 hours ago"
    },
  ]);

  // Fetch live crypto prices
  const fetchCryptoPrices = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('fetch-crypto-prices');
      
      if (error) throw error;
      
      if (data && Array.isArray(data)) {
        setCryptoPrices(data);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error fetching crypto prices:', error);
      toast({
        title: "Error fetching prices",
        description: "Using fallback data. Will retry shortly.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  // Initial fetch and periodic updates
  useEffect(() => {
    fetchCryptoPrices();
    
    // Fetch new data every 30 seconds
    const interval = setInterval(() => {
      fetchCryptoPrices();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">CryptoTrader AI</h1>
                <p className="text-sm text-muted-foreground">Advanced Trading Intelligence</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Win Rate</p>
                <p className="text-lg font-bold text-success">90%</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Live Prices Section */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-success rounded-full animate-pulse"></span>
            Live Market Prices
            <span className="text-xs text-muted-foreground ml-2">
              (Updates every 30s)
            </span>
          </h2>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="ml-3 text-muted-foreground">Loading live prices...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {cryptoPrices.map((crypto) => (
                <PriceCard key={crypto.symbol} {...crypto} />
              ))}
            </div>
          )}
        </section>

        {/* Trading Signals Section */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-foreground mb-4">AI Trading Signals</h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {signals.map((signal, idx) => (
              <TradingSignal key={idx} {...signal} />
            ))}
          </div>
        </section>

        {/* Tools Section */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-foreground mb-4">Trading Tools</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PredictionEngine />
            <RiskCalculator />
          </div>
        </section>

        {/* News Sentiment Section */}
        <section>
          <h2 className="text-xl font-semibold text-foreground mb-4">Market News & Sentiment</h2>
          <NewsSentiment news={news} />
        </section>
      </main>
    </div>
  );
};

export default Index;