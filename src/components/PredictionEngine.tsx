import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Sparkles, Loader2, Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";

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
  const [chartImage, setChartImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setChartImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setChartImage(null);
    setImagePreview(null);
  };

  const handlePredict = async () => {
    if (!userId || !subscription) {
      toast({
        title: "Error",
        description: "Please log in to generate predictions",
        variant: "destructive",
      });
      return;
    }

    if (!chartImage) {
      toast({
        title: "Error",
        description: "Please upload a chart image for analysis",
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
      // Upload chart image to storage
      const fileExt = chartImage.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('chart-images')
        .upload(fileName, chartImage);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('chart-images')
        .getPublicUrl(fileName);

      // Convert image to base64 for AI analysis
      const base64Image = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(chartImage);
      });

      // Call edge function with image
      const { data, error } = await supabase.functions.invoke('analyze-trade', {
        body: { 
          asset, 
          timeframe: parseInt(timeframe),
          chartImage: base64Image
        }
      });

      if (error) throw error;

      // Add chart image URL to prediction for display
      setPrediction({ ...data, chartImageUrl: publicUrl });

      // Save prediction to database
      const { error: saveError } = await supabase
        .from('predictions')
        .insert({
          user_id: userId,
          asset,
          timeframe: parseInt(timeframe),
          direction: data.direction,
          confidence: data.confidence,
          strategy: data.strategy,
          entry_price: data.entryPrice,
          take_profit: data.takeProfit,
          stop_loss: data.stopLoss,
          chart_image_url: publicUrl,
          analysis: data.analysis
        });

      if (saveError) console.error('Error saving prediction:', saveError);
      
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

        <div>
          <Label htmlFor="chart" className="text-foreground">Upload Chart Image</Label>
          <div className="mt-2">
            {!imagePreview ? (
              <label className="flex items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                <div className="flex flex-col items-center gap-2">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Click to upload chart</span>
                </div>
                <Input
                  id="chart"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative">
                <img 
                  src={imagePreview} 
                  alt="Chart preview" 
                  className="w-full h-48 object-contain rounded-lg border border-border"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={removeImage}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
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
            {prediction.chartImageUrl && (
              <div className="relative">
                <img 
                  src={prediction.chartImageUrl} 
                  alt="Analyzed chart" 
                  className="w-full rounded-lg border border-border"
                />
              </div>
            )}
            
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
