import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CheckCircle, XCircle, MinusCircle, TrendingUp, TrendingDown } from 'lucide-react';

interface PredictionFeedbackProps {
  prediction: {
    id: string;
    asset: string;
    timeframe: number;
    direction: string;
    confidence: number;
    entry_price: number | null;
    take_profit: number | null;
    stop_loss: number | null;
    created_at: string;
    outcome?: string | null;
  };
  onUpdate?: () => void;
}

export const PredictionFeedback = ({ prediction, onUpdate }: PredictionFeedbackProps) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [exitPrice, setExitPrice] = useState('');
  const [feedback, setFeedback] = useState('');
  const [selectedOutcome, setSelectedOutcome] = useState<string | null>(null);

  const handleOutcomeUpdate = async (outcome: 'win' | 'loss' | 'breakeven') => {
    if (!exitPrice) {
      toast.error('Please enter the exit price');
      return;
    }

    setIsUpdating(true);
    try {
      const actualExitPrice = parseFloat(exitPrice);
      const entryPrice = prediction.entry_price || 0;
      
      // Calculate P&L percentage
      let pnlPercentage = 0;
      if (prediction.direction === 'UP') {
        pnlPercentage = ((actualExitPrice - entryPrice) / entryPrice) * 100;
      } else {
        pnlPercentage = ((entryPrice - actualExitPrice) / entryPrice) * 100;
      }

      const { error } = await supabase
        .from('predictions')
        .update({
          outcome,
          actual_exit_price: actualExitPrice,
          pnl_percentage: pnlPercentage,
          user_feedback: feedback || null,
          closed_at: new Date().toISOString(),
        })
        .eq('id', prediction.id);

      if (error) throw error;

      toast.success(`Prediction marked as ${outcome}!`);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error updating prediction:', error);
      toast.error('Failed to update prediction outcome');
    } finally {
      setIsUpdating(false);
    }
  };

  if (prediction.outcome && prediction.outcome !== 'pending') {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            {prediction.outcome === 'win' && <CheckCircle className="h-5 w-5 text-green-500" />}
            {prediction.outcome === 'loss' && <XCircle className="h-5 w-5 text-red-500" />}
            {prediction.outcome === 'breakeven' && <MinusCircle className="h-5 w-5 text-yellow-500" />}
            Trade Closed - {prediction.outcome.toUpperCase()}
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-lg">Mark Trade Outcome</CardTitle>
        <CardDescription>
          Once your trade is closed, record the outcome to help improve future predictions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="exitPrice">Exit Price</Label>
          <Input
            id="exitPrice"
            type="number"
            step="0.01"
            placeholder="Enter your exit price"
            value={exitPrice}
            onChange={(e) => setExitPrice(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="feedback">Notes (Optional)</Label>
          <Textarea
            id="feedback"
            placeholder="Add any notes about this trade (e.g., why it worked/didn't work)"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={3}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button
            variant="outline"
            className="flex items-center gap-2 border-green-500/50 hover:bg-green-500/10"
            onClick={() => handleOutcomeUpdate('win')}
            disabled={isUpdating || !exitPrice}
          >
            <TrendingUp className="h-4 w-4" />
            Win
          </Button>
          <Button
            variant="outline"
            className="flex items-center gap-2 border-red-500/50 hover:bg-red-500/10"
            onClick={() => handleOutcomeUpdate('loss')}
            disabled={isUpdating || !exitPrice}
          >
            <TrendingDown className="h-4 w-4" />
            Loss
          </Button>
          <Button
            variant="outline"
            className="flex items-center gap-2 border-yellow-500/50 hover:bg-yellow-500/10"
            onClick={() => handleOutcomeUpdate('breakeven')}
            disabled={isUpdating || !exitPrice}
          >
            <MinusCircle className="h-4 w-4" />
            B/E
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
