ALTER TABLE public.monthly_budgets
  ADD COLUMN restaurant_plan numeric(14,2) NOT NULL DEFAULT 1400 CHECK (restaurant_plan >= 0);