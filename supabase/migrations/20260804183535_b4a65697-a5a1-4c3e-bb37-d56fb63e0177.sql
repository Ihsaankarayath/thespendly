-- Ensure one budget row per user per month
CREATE UNIQUE INDEX IF NOT EXISTS monthly_budgets_user_year_month_key
  ON public.monthly_budgets (user_id, year, month);

-- Copy the latest previous budget into the current month for every user missing one
CREATE OR REPLACE FUNCTION public.carry_forward_monthly_budgets()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  y smallint := EXTRACT(YEAR FROM CURRENT_DATE)::smallint;
  m smallint := EXTRACT(MONTH FROM CURRENT_DATE)::smallint;
  inserted integer;
BEGIN
  WITH latest AS (
    SELECT DISTINCT ON (b.user_id)
      b.user_id, b.total_budget, b.savings_target
    FROM public.monthly_budgets b
    WHERE (b.year::int * 12 + b.month::int) < (y::int * 12 + m::int)
    ORDER BY b.user_id, b.year DESC, b.month DESC
  )
  INSERT INTO public.monthly_budgets (user_id, year, month, total_budget, savings_target)
  SELECT l.user_id, y, m, l.total_budget, l.savings_target
  FROM latest l
  ON CONFLICT (user_id, year, month) DO NOTHING;

  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.carry_forward_monthly_budgets() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.carry_forward_monthly_budgets() TO service_role;

-- Per-user version, callable by the signed-in user only for themselves
CREATE OR REPLACE FUNCTION public.ensure_current_month_budget()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  y smallint := EXTRACT(YEAR FROM CURRENT_DATE)::smallint;
  m smallint := EXTRACT(MONTH FROM CURRENT_DATE)::smallint;
  inserted integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  WITH latest AS (
    SELECT b.total_budget, b.savings_target
    FROM public.monthly_budgets b
    WHERE b.user_id = uid
      AND (b.year::int * 12 + b.month::int) < (y::int * 12 + m::int)
    ORDER BY b.year DESC, b.month DESC
    LIMIT 1
  )
  INSERT INTO public.monthly_budgets (user_id, year, month, total_budget, savings_target)
  SELECT uid, y, m, l.total_budget, l.savings_target
  FROM latest l
  ON CONFLICT (user_id, year, month) DO NOTHING;

  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_current_month_budget() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_current_month_budget() TO authenticated, service_role;