import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { PredictionFeedback } from './PredictionFeedback';
import { TrendingUp, TrendingDown, Clock, Target, StopCircle } from 'lucide-react';
import { format } from 'date-fns';

interface Prediction {
  id: string;
  asset: string;
  timeframe: number;
  direction: string;
  confidence: number;
  entry_price: number | null;
  take_profit: number | null;
  stop_loss: number | null;
  strategy: string | null;
  chart_image_url: string | null;
  created_at: string;
  outcome: string | null;
  actual_exit_price: number | null;
  pnl_percentage: number | null;
}

export const PredictionHistory = () => {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPredictions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('predictions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setPredictions(data || []);
    } catch (error) {
      console.error('Error fetching predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
  }, []);

  if (loading) {
    return <div>Loading predictions...</div>;
  }

  if (predictions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Prediction History</CardTitle>
          <CardDescription>Your past predictions will appear here</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Predictions</CardTitle>
        <CardDescription>Track and learn from your trading history</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] pr-4">
          <div className="space-y-4">
            {predictions.map((prediction, index) => (
              <div key={prediction.id}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-lg">{prediction.asset}</h4>
                        <Badge variant={prediction.direction === 'UP' ? 'default' : 'destructive'}>
                          {prediction.direction === 'UP' ? (
                            <TrendingUp className="h-3 w-3 mr-1" />
                          ) : (
                            <TrendingDown className="h-3 w-3 mr-1" />
                          )}
                          {prediction.direction}
                        </Badge>
                        <Badge variant="outline">{prediction.timeframe}m</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {format(new Date(prediction.created_at), 'MMM dd, yyyy HH:mm')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">Confidence</div>
                      <div className="text-xl font-bold">{prediction.confidence}%</div>
                    </div>
                  </div>

                  {prediction.strategy && (
                    <Badge variant="secondary" className="text-xs">
                      {prediction.strategy}
                    </Badge>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-sm">
                    {prediction.entry_price && (
                      <div>
                        <div className="text-muted-foreground flex items-center gap-1">
                          <Target className="h-3 w-3" />
                          Entry
                        </div>
                        <div className="font-medium">{prediction.entry_price.toFixed(2)}</div>
                      </div>
                    )}
                    {prediction.take_profit && (
                      <div>
                        <div className="text-muted-foreground flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          TP
                        </div>
                        <div className="font-medium text-green-500">{prediction.take_profit.toFixed(2)}</div>
                      </div>
                    )}
                    {prediction.stop_loss && (
                      <div>
                        <div className="text-muted-foreground flex items-center gap-1">
                          <StopCircle className="h-3 w-3" />
                          SL
                        </div>
                        <div className="font-medium text-red-500">{prediction.stop_loss.toFixed(2)}</div>
                      </div>
                    )}
                  </div>

                  {prediction.pnl_percentage !== null && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">P&L: </span>
                      <span className={prediction.pnl_percentage >= 0 ? 'text-green-500 font-semibold' : 'text-red-500 font-semibold'}>
                        {prediction.pnl_percentage >= 0 ? '+' : ''}{prediction.pnl_percentage.toFixed(2)}%
                      </span>
                    </div>
                  )}

                  {prediction.chart_image_url && (
                    <img
                      src={prediction.chart_image_url}
                      alt="Trading chart"
                      className="w-full rounded-md border border-border"
                    />
                  )}

                  <PredictionFeedback prediction={prediction} onUpdate={fetchPredictions} />
                </div>
                {index < predictions.length - 1 && <Separator className="my-4" />}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
