-- Add RLS policies for updating prediction outcomes
CREATE POLICY "Users can update their own prediction outcomes"
ON public.predictions
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Admins can update all prediction outcomes
CREATE POLICY "Admins can update all predictions"
ON public.predictions
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));