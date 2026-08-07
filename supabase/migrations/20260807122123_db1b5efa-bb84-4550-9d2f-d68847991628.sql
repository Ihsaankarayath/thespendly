ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'UTC';

-- Carry-forward now respects each user's own timezone.
CREATE OR REPLACE FUNCTION public.carry_forward_monthly_budgets()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  inserted integer;
BEGIN
  WITH tz AS (
    SELECT p.id AS user_id,
           (now() AT TIME ZONE COALESCE(NULLIF(p.timezone, ''), 'UTC'))::date AS local_today
    FROM public.profiles p
  ),
  latest AS (
    SELECT DISTINCT ON (b.user_id)
      b.user_id, b.total_budget, b.savings_target,
      EXTRACT(YEAR FROM tz.local_today)::smallint AS y,
      EXTRACT(MONTH FROM tz.local_today)::smallint AS m
    FROM public.monthly_budgets b
    JOIN tz ON tz.user_id = b.user_id
    WHERE (b.year::int * 12 + b.month::int)
          < (EXTRACT(YEAR FROM tz.local_today)::int * 12 + EXTRACT(MONTH FROM tz.local_today)::int)
    ORDER BY b.user_id, b.year DESC, b.month DESC
  )
  INSERT INTO public.monthly_budgets (user_id, year, month, total_budget, savings_target)
  SELECT l.user_id, l.y, l.m, l.total_budget, l.savings_target
  FROM latest l
  ON CONFLICT (user_id, year, month) DO NOTHING;

  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$function$;

-- Client passes its local year/month so the "current month" is never UTC-shifted.
CREATE OR REPLACE FUNCTION public.ensure_current_month_budget(_year integer DEFAULT NULL, _month integer DEFAULT NULL)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  y smallint;
  m smallint;
  inserted integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  IF _year IS NULL OR _month IS NULL THEN
    y := EXTRACT(YEAR FROM CURRENT_DATE)::smallint;
    m := EXTRACT(MONTH FROM CURRENT_DATE)::smallint;
  ELSE
    IF _month < 1 OR _month > 12 OR _year < 2000 OR _year > 2100 THEN
      RAISE EXCEPTION 'invalid period';
    END IF;
    y := _year::smallint;
    m := _month::smallint;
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
$function$;

DROP FUNCTION IF EXISTS public.ensure_current_month_budget();