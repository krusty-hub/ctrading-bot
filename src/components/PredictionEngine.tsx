import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface PredictionEngineProps {
  userId?: string;
  subscription?: any;
}

const PredictionEngine = ({ userId, subscription }: PredictionEngineProps) => {
  const { toast } = useToast();
  const [asset, setAsset] = useState("BTC/USD");
  const [timeframe, setTimeframe] = useState("30");
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<any>(null);

  const handlePredict = async () => {
    if (!userId || !subscription) {
      toast({
        title: "Error",
        description: "Please log in to generate predictions",
        variant: "destructive",
      });
      return;
    }

    // Check if user has predictions remaining
    if (subscription.tier !== 3 && subscription.predictions_used >= subscription.predictions_limit) {
      toast({
        title: "Limit Reached",
        description: "You've used all your predictions. Please upgrade to continue.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-trade', {
        body: { asset, timeframe: parseInt(timeframe) }
      });

      if (error) throw error;

      setPrediction(data);
      
      // Increment usage count
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({ predictions_used: subscription.predictions_used + 1 })
        .eq('user_id', userId);

      if (updateError) console.error('Error updating usage:', updateError);

      toast({
        title: "Analysis Complete",
        description: `Prediction generated for ${asset}`,
      });
    } catch (error) {
      console.error('Prediction error:', error);
      toast({
        title: "Error",
        description: "Failed to generate prediction",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6 bg-card border-border">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">AI Prediction Engine</h3>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="asset" className="text-foreground">Trading Pair</Label>
          <Select value={asset} onValueChange={setAsset}>
            <SelectTrigger className="bg-background border-border text-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BTC/USD">BTC/USD</SelectItem>
              <SelectItem value="ETH/USD">ETH/USD</SelectItem>
              <SelectItem value="BNB/USD">BNB/USD</SelectItem>
              <SelectItem value="XAU/USD">XAU/USD</SelectItem>
              <SelectItem value="GBP/USD">GBP/USD</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="timeframe" className="text-foreground">Prediction Timeframe</Label>
          <Select value={timeframe} onValueChange={setTimeframe}>
            <SelectTrigger className="bg-background border-border text-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 minutes</SelectItem>
              <SelectItem value="15">15 minutes</SelectItem>
              <SelectItem value="30">30 minutes</SelectItem>
              <SelectItem value="60">1 hour</SelectItem>
              <SelectItem value="240">4 hours</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={handlePredict} 
          disabled={loading}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Prediction
            </>
          )}
        </Button>

        {prediction && (
          <div className="mt-6 space-y-4">
            <div className="p-4 bg-gradient-to-br from-primary/10 to-transparent rounded-lg border border-primary/30">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Direction:</span>
                  <span className={`text-xl font-bold ${
                    prediction.direction === 'UP' ? 'text-success' : 'text-destructive'
                  }`}>
                    {prediction.direction}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Confidence:</span>
                  <span className="text-xl font-bold text-primary">{prediction.confidence}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Strategy:</span>
                  <span className="text-sm font-medium text-foreground">{prediction.strategy}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-card/50 rounded-lg border border-border space-y-3">
              <h4 className="text-sm font-semibold text-foreground mb-2">Trade Levels</h4>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Entry Price:</span>
                <span className="text-base font-bold text-foreground">
                  ${prediction.entryPrice?.toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Take Profit:</span>
                <span className="text-base font-bold text-success">
                  ${prediction.takeProfit?.toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Stop Loss:</span>
                <span className="text-base font-bold text-destructive">
                  ${prediction.stopLoss?.toLocaleString()}
                </span>
              </div>

              <div className="pt-2 mt-2 border-t border-border">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Risk:Reward</span>
                  <span className="text-foreground font-medium">
                    1:{prediction.entryPrice && prediction.takeProfit && prediction.stopLoss ? 
                      Math.abs(
                        (prediction.takeProfit - prediction.entryPrice) / 
                        (prediction.entryPrice - prediction.stopLoss)
                      ).toFixed(2) : 'N/A'
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default PredictionEngine;
