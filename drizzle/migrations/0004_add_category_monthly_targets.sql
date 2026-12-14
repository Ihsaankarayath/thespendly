CREATE TABLE public.category_monthly_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  month date NOT NULL,
  category text NOT NULL,
  monthly_limit numeric(14,2) NOT NULL CHECK (monthly_limit > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT category_monthly_targets_month_start CHECK (month = date_trunc('month', month)::date),
  CONSTRAINT category_monthly_targets_user_month_category_key UNIQUE (user_id, month, category)
);

CREATE INDEX category_monthly_targets_user_month_idx
  ON public.category_monthly_targets (user_id, month);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.category_monthly_targets TO authenticated;
GRANT ALL ON public.category_monthly_targets TO service_role;

ALTER TABLE public.category_monthly_targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own category targets"
  ON public.category_monthly_targets FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own category targets"
  ON public.category_monthly_targets FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own category targets"
  ON public.category_monthly_targets FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own category targets"
  ON public.category_monthly_targets FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_category_monthly_targets_updated_at
  BEFORE UPDATE ON public.category_monthly_targets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();