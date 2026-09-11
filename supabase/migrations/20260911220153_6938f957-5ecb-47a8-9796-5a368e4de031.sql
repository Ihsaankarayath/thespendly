ALTER TABLE public.monthly_budgets
  ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0
  CHECK (revision >= 0);

CREATE OR REPLACE FUNCTION public.save_monthly_income(
  _year integer,
  _month integer,
  _expected_revision integer,
  _allowance numeric,
  _scholarship numeric,
  _parents numeric,
  _part_time numeric,
  _savings_target numeric,
  _occurred_on date
)
RETURNS TABLE(revision integer, updated_at timestamptz)
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  current_revision integer;
  saved_revision integer;
  saved_updated_at timestamptz;
  period_start date;
  period_end date;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  IF _month < 1 OR _month > 12 OR _year < 2000 OR _year > 2100 THEN
    RAISE EXCEPTION 'invalid period';
  END IF;

  IF _expected_revision < 0 OR _allowance < 0 OR _scholarship < 0
     OR _parents < 0 OR _part_time < 0 OR _savings_target < 0 THEN
    RAISE EXCEPTION 'invalid planner values';
  END IF;

  period_start := make_date(_year, _month, 1);
  period_end := (period_start + interval '1 month')::date;

  SELECT b.revision
    INTO current_revision
  FROM public.monthly_budgets b
  WHERE b.user_id = uid AND b.year = _year AND b.month = _month
  FOR UPDATE;

  IF NOT FOUND THEN
    IF _expected_revision <> 0 THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'PLANNER_CONFLICT';
    END IF;

    INSERT INTO public.monthly_budgets
      (user_id, year, month, total_budget, savings_target, revision)
    VALUES
      (uid, _year, _month, _allowance + _scholarship + _parents + _part_time, _savings_target, 1)
    RETURNING monthly_budgets.revision, monthly_budgets.updated_at
      INTO saved_revision, saved_updated_at;
  ELSE
    IF current_revision <> _expected_revision THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'PLANNER_CONFLICT';
    END IF;

    UPDATE public.monthly_budgets
    SET total_budget = _allowance + _scholarship + _parents + _part_time,
        savings_target = _savings_target,
        revision = monthly_budgets.revision + 1
    WHERE user_id = uid AND year = _year AND month = _month
    RETURNING monthly_budgets.revision, monthly_budgets.updated_at
      INTO saved_revision, saved_updated_at;
  END IF;

  DELETE FROM public.transactions t
  WHERE t.user_id = uid
    AND t.type = 'income'
    AND t.occurred_on >= period_start
    AND t.occurred_on < period_end
    AND t.income_source_id IN (
      SELECT s.id
      FROM public.income_sources s
      WHERE s.name IN ('Allowance', 'Scholarship', 'Money from Parents', 'Part-time Income')
        AND (s.user_id IS NULL OR s.user_id = uid)
    );

  INSERT INTO public.transactions
    (user_id, amount, type, income_source_id, description, occurred_on)
  SELECT uid, v.amount, 'income'::public.transaction_type, source.id, v.source_name, _occurred_on
  FROM (VALUES
    ('Allowance'::text, _allowance),
    ('Scholarship'::text, _scholarship),
    ('Money from Parents'::text, _parents),
    ('Part-time Income'::text, _part_time)
  ) AS v(source_name, amount)
  CROSS JOIN LATERAL (
    SELECT s.id
    FROM public.income_sources s
    WHERE s.name = v.source_name
      AND (s.user_id IS NULL OR s.user_id = uid)
    ORDER BY (s.user_id = uid) DESC
    LIMIT 1
  ) AS source
  WHERE v.amount > 0;

  RETURN QUERY SELECT saved_revision, saved_updated_at;
END;
$function$;

REVOKE ALL ON FUNCTION public.save_monthly_income(integer, integer, integer, numeric, numeric, numeric, numeric, numeric, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_monthly_income(integer, integer, integer, numeric, numeric, numeric, numeric, numeric, date) TO authenticated, service_role;