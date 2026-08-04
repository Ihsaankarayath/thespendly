CREATE OR REPLACE FUNCTION public.ensure_current_month_budget()
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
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