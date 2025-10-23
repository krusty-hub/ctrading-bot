-- Create storage bucket for chart images
INSERT INTO storage.buckets (id, name, public)
VALUES ('chart-images', 'chart-images', true);

-- Create predictions table to store predictions with chart images
CREATE TABLE public.predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  asset TEXT NOT NULL,
  timeframe INTEGER NOT NULL,
  direction TEXT NOT NULL,
  confidence INTEGER NOT NULL,
  strategy TEXT,
  entry_price NUMERIC,
  take_profit NUMERIC,
  stop_loss NUMERIC,
  chart_image_url TEXT,
  analysis TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;

-- Users can view their own predictions
CREATE POLICY "Users can view their own predictions"
ON public.predictions
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own predictions
CREATE POLICY "Users can create their own predictions"
ON public.predictions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Admins can view all predictions
CREATE POLICY "Admins can view all predictions"
ON public.predictions
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Storage policies for chart images
CREATE POLICY "Users can upload their own chart images"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'chart-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own chart images"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'chart-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Chart images are publicly accessible"
ON storage.objects
FOR SELECT
USING (bucket_id = 'chart-images');

CREATE POLICY "Admins can view all chart images"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'chart-images' AND
  has_role(auth.uid(), 'admin'::app_role)
);