-- Add prediction outcome tracking fields
ALTER TABLE public.predictions
ADD COLUMN IF NOT EXISTS outcome VARCHAR(20) CHECK (outcome IN ('win', 'loss', 'breakeven', 'pending')),
ADD COLUMN IF NOT EXISTS actual_exit_price DECIMAL,
ADD COLUMN IF NOT EXISTS pnl_percentage DECIMAL,
ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS user_feedback TEXT,
ADD COLUMN IF NOT EXISTS risk_reward_ratio DECIMAL DEFAULT 2.0;

-- Set default outcome to pending for existing records
UPDATE public.predictions SET outcome = 'pending' WHERE outcome IS NULL;

-- Create index for performance queries
CREATE INDEX IF NOT EXISTS idx_predictions_outcome ON public.predictions(outcome);
CREATE INDEX IF NOT EXISTS idx_predictions_timeframe ON public.predictions(timeframe);
CREATE INDEX IF NOT EXISTS idx_predictions_asset ON public.predictions(asset);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON public.predictions(created_at DESC);

-- Create a view for prediction performance analytics
CREATE OR REPLACE VIEW prediction_performance AS
SELECT 
  asset,
  timeframe,
  direction,
  COUNT(*) as total_predictions,
  COUNT(*) FILTER (WHERE outcome = 'win') as wins,
  COUNT(*) FILTER (WHERE outcome = 'loss') as losses,
  COUNT(*) FILTER (WHERE outcome = 'pending') as pending,
  ROUND(AVG(confidence), 2) as avg_confidence,
  ROUND(AVG(pnl_percentage) FILTER (WHERE outcome IN ('win', 'loss')), 2) as avg_pnl,
  ROUND(100.0 * COUNT(*) FILTER (WHERE outcome = 'win') / NULLIF(COUNT(*) FILTER (WHERE outcome IN ('win', 'loss')), 0), 2) as win_rate
FROM public.predictions
GROUP BY asset, timeframe, direction;

-- Grant access to the view
GRANT SELECT ON prediction_performance TO authenticated;

COMMENT ON VIEW prediction_performance IS 'Aggregated prediction performance metrics for learning and improvement';