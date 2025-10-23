-- Fix security definer view by recreating with security_invoker=on
DROP VIEW IF EXISTS prediction_performance;

CREATE VIEW prediction_performance 
WITH (security_invoker=on)
AS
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