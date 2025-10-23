import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PriceCard from "@/components/PriceCard";
import TradingSignal from "@/components/TradingSignal";
import RiskCalculator from "@/components/RiskCalculator";
import NewsSentiment from "@/components/NewsSentiment";
import PredictionEngine from "@/components/PredictionEngine";
import { PredictionHistory } from "@/components/PredictionHistory";
import Header from "@/components/Header";
import SubscriptionTiers from "@/components/SubscriptionTiers";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";

const Index = () => {
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [cryptoPrices, setCryptoPrices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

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

  useEffect(() => {
    checkAuth();
    fetchCryptoPrices();
    
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchUserSubscription(session.user.id);
        } else {
          setSubscription(null);
        }
      }
    );

    // Refresh prices every 30 seconds
    const interval = setInterval(fetchCryptoPrices, 30000);
    
    return () => {
      clearInterval(interval);
      authSubscription.unsubscribe();
    };
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    
    if (!user) {
      navigate("/auth");
      return;
    }
    
    await fetchUserSubscription(user.id);
  };

  const fetchUserSubscription = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (error) throw error;
      setSubscription(data);

      // Check if user has exceeded their limit
      if (data.tier !== 3 && data.predictions_used >= data.predictions_limit) {
        setShowUpgrade(true);
      }
    } catch (error) {
      console.error("Error fetching subscription:", error);
    }
  };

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

  const handleSubscribe = async (tier: number) => {
    if (!user) {
      navigate("/auth");
      return;
    }

    toast({
      title: "Payment Integration",
      description: "Crypto payment gateway integration coming soon! Contact admin for manual upgrade.",
    });
  };

  const canUsePredictions = () => {
    if (!subscription) return false;
    if (subscription.tier === 3) return true; // Unlimited
    return subscription.predictions_used < subscription.predictions_limit;
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            AI-Powered Trading Bot
          </h1>
          <p className="text-xl text-muted-foreground">
            Real-time market analysis with advanced AI predictions
          </p>
        </div>

        {showUpgrade && (
          <Card className="p-6 mb-8 border-destructive">
            <h3 className="text-xl font-bold text-destructive mb-2">Prediction Limit Reached</h3>
            <p className="text-muted-foreground mb-4">
              You've used all your free predictions. Upgrade to continue getting AI-powered trade setups.
            </p>
          </Card>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-12">
              {cryptoPrices.map((crypto) => (
                <PriceCard key={crypto.symbol} {...crypto} />
              ))}
            </div>

            {showUpgrade ? (
              <SubscriptionTiers onSubscribe={handleSubscribe} />
            ) : canUsePredictions() ? (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                  <TradingSignal 
                    asset="BTC/USD"
                    signal="BUY"
                    confidence={85}
                    strategies={["RSI Divergence", "Moving Average Crossover", "Volume Analysis"]}
                    timeframe="4H"
                    riskLevel="MEDIUM"
                  />
                  <RiskCalculator />
                </div>

                <div className="grid gap-8 lg:grid-cols-3 mb-12">
                  <div className="lg:col-span-2 space-y-8">
                    <PredictionEngine userId={user?.id} subscription={subscription} />
                    <NewsSentiment news={news} />
                  </div>
                  <div>
                    <PredictionHistory />
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-2xl font-bold mb-4">Loading your subscription...</h3>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Index;
