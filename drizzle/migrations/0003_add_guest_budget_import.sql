ALTER TABLE public.monthly_budgets
  ADD COLUMN IF NOT EXISTS next_payday date,
  ADD COLUMN IF NOT EXISTS next_bill numeric(12,2) CHECK (next_bill IS NULL OR next_bill >= 0);

CREATE TABLE public.guest_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  import_key uuid NOT NULL,
  entry_count integer NOT NULL CHECK (entry_count >= 0 AND entry_count <= 502),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, import_key)
);
GRANT SELECT ON public.guest_imports TO authenticated;
GRANT ALL ON public.guest_imports TO service_role;
ALTER TABLE public.guest_imports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own guest import receipts"
ON public.guest_imports FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);
CREATE INDEX guest_imports_user_id_idx ON public.guest_imports (user_id);

CREATE OR REPLACE FUNCTION public.import_guest_budget(
  _import_key uuid,
  _income jsonb,
  _expenses jsonb,
  _goals jsonb,
  _profile jsonb,
  _next_payday date,
  _next_bill numeric,
  _occurred_on date
)
RETURNS TABLE(already_imported boolean, imported_entries integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  uid uuid := auth.uid();
  item jsonb;
  category_name text;
  expense_name text;
  expense_date date;
  amount_value numeric;
  category_uuid uuid;
  subcategory_uuid uuid;
  source_uuid uuid;
  goal_name text;
  goal_target numeric;
  goal_saved numeric;
  goal_deadline date;
  allowance_value numeric;
  scholarship_value numeric;
  parents_value numeric;
  part_time_value numeric;
  savings_value numeric;
  source_name text;
  source_amount numeric;
  period_start date;
  period_end date;
  total_entries integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;
  IF _import_key IS NULL OR _occurred_on IS NULL THEN
    RAISE EXCEPTION 'invalid import request';
  END IF;
  IF jsonb_typeof(COALESCE(_income, '{}'::jsonb)) <> 'object'
     OR jsonb_typeof(COALESCE(_profile, '{}'::jsonb)) <> 'object'
     OR jsonb_typeof(COALESCE(_expenses, '[]'::jsonb)) <> 'array'
     OR jsonb_typeof(COALESCE(_goals, '[]'::jsonb)) <> 'array' THEN
    RAISE EXCEPTION 'invalid import payload';
  END IF;
  IF jsonb_array_length(COALESCE(_expenses, '[]'::jsonb)) > 500
     OR jsonb_array_length(COALESCE(_goals, '[]'::jsonb)) > 100 THEN
    RAISE EXCEPTION 'import is too large';
  END IF;
  IF _next_bill IS NOT NULL AND (_next_bill < 0 OR _next_bill > 9999999999) THEN
    RAISE EXCEPTION 'invalid next bill';
  END IF;

  allowance_value := COALESCE((_income->>'allowance')::numeric, 0);
  scholarship_value := COALESCE((_income->>'scholarship')::numeric, 0);
  parents_value := COALESCE((_income->>'parents')::numeric, 0);
  part_time_value := COALESCE((_income->>'partTime')::numeric, 0);
  savings_value := COALESCE((_income->>'savingsTarget')::numeric, 0);
  IF allowance_value < 0 OR scholarship_value < 0 OR parents_value < 0
     OR part_time_value < 0 OR savings_value < 0
     OR allowance_value > 9999999999 OR scholarship_value > 9999999999
     OR parents_value > 9999999999 OR part_time_value > 9999999999
     OR savings_value > 9999999999 THEN
    RAISE EXCEPTION 'invalid income values';
  END IF;

  total_entries := jsonb_array_length(COALESCE(_expenses, '[]'::jsonb))
    + jsonb_array_length(COALESCE(_goals, '[]'::jsonb));
  IF allowance_value + scholarship_value + parents_value + part_time_value > 0
     OR savings_value > 0 OR _next_payday IS NOT NULL OR _next_bill IS NOT NULL THEN
    total_entries := total_entries + 1;
  END IF;
  IF NULLIF(BTRIM(COALESCE(_profile->>'name', '')), '') IS NOT NULL THEN
    total_entries := total_entries + 1;
  END IF;

  INSERT INTO public.guest_imports (user_id, import_key, entry_count)
  VALUES (uid, _import_key, total_entries)
  ON CONFLICT (user_id, import_key) DO NOTHING
  RETURNING guest_imports.entry_count INTO imported_entries;

  IF NOT FOUND THEN
    SELECT true, g.entry_count
      INTO already_imported, imported_entries
    FROM public.guest_imports g
    WHERE g.user_id = uid AND g.import_key = _import_key;
    RETURN NEXT;
    RETURN;
  END IF;
  already_imported := false;

  period_start := date_trunc('month', _occurred_on)::date;
  period_end := (period_start + interval '1 month')::date;

  INSERT INTO public.monthly_budgets
    (user_id, year, month, total_budget, savings_target, next_payday, next_bill)
  VALUES
    (uid, EXTRACT(year FROM period_start)::smallint, EXTRACT(month FROM period_start)::smallint,
     allowance_value + scholarship_value + parents_value + part_time_value,
     savings_value, _next_payday, _next_bill)
  ON CONFLICT (user_id, year, month) DO UPDATE SET
    total_budget = CASE
      WHEN monthly_budgets.total_budget = 0 THEN EXCLUDED.total_budget
      ELSE monthly_budgets.total_budget
    END,
    savings_target = CASE
      WHEN monthly_budgets.savings_target = 0 THEN EXCLUDED.savings_target
      ELSE monthly_budgets.savings_target
    END,
    next_payday = COALESCE(monthly_budgets.next_payday, EXCLUDED.next_payday),
    next_bill = COALESCE(monthly_budgets.next_bill, EXCLUDED.next_bill),
    revision = monthly_budgets.revision + 1;

  FOR source_name, source_amount IN
    SELECT * FROM (VALUES
      ('Allowance'::text, allowance_value),
      ('Scholarship'::text, scholarship_value),
      ('Money from Parents'::text, parents_value),
      ('Part-time Income'::text, part_time_value)
    ) AS values_to_import(name, amount)
  LOOP
    IF source_amount <= 0 THEN
      CONTINUE;
    END IF;
    SELECT s.id INTO source_uuid
    FROM public.income_sources s
    WHERE s.name = source_name AND (s.user_id IS NULL OR s.user_id = uid)
    ORDER BY (s.user_id = uid) DESC
    LIMIT 1;
    IF source_uuid IS NULL THEN
      INSERT INTO public.income_sources (user_id, name)
      VALUES (uid, source_name)
      RETURNING id INTO source_uuid;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.transactions t
      WHERE t.user_id = uid AND t.type = 'income'
        AND t.income_source_id = source_uuid
        AND t.occurred_on >= period_start AND t.occurred_on < period_end
    ) THEN
      INSERT INTO public.transactions
        (user_id, amount, type, income_source_id, description, occurred_on)
      VALUES
        (uid, source_amount, 'income', source_uuid, source_name, _occurred_on);
    END IF;
  END LOOP;

  FOR item IN SELECT value FROM jsonb_array_elements(COALESCE(_expenses, '[]'::jsonb))
  LOOP
    IF jsonb_typeof(item) <> 'object' THEN
      RAISE EXCEPTION 'invalid expense entry';
    END IF;
    category_name := BTRIM(item->>'category');
    expense_name := BTRIM(item->>'name');
    amount_value := (item->>'amount')::numeric;
    expense_date := (item->>'date')::date;
    IF category_name IS NULL OR category_name = '' OR length(category_name) > 100
       OR expense_name IS NULL OR expense_name = '' OR length(expense_name) > 160
       OR amount_value <= 0 OR amount_value > 9999999999 OR expense_date IS NULL THEN
      RAISE EXCEPTION 'invalid expense entry';
    END IF;

    SELECT c.id INTO category_uuid
    FROM public.categories c
    WHERE c.name = category_name AND (c.user_id IS NULL OR c.user_id = uid)
    ORDER BY (c.user_id = uid) DESC
    LIMIT 1;
    IF category_uuid IS NULL THEN
      INSERT INTO public.categories (user_id, name)
      VALUES (uid, category_name)
      RETURNING id INTO category_uuid;
    END IF;

    SELECT s.id INTO subcategory_uuid
    FROM public.subcategories s
    WHERE s.category_id = category_uuid AND s.name = expense_name
      AND (s.user_id IS NULL OR s.user_id = uid)
    ORDER BY (s.user_id = uid) DESC
    LIMIT 1;

    INSERT INTO public.transactions
      (user_id, amount, type, category_id, subcategory_id, description, occurred_on, source)
    VALUES
      (uid, amount_value, 'expense', category_uuid, subcategory_uuid,
       expense_name, expense_date, COALESCE(item->>'source', 'manual'));
  END LOOP;

  FOR item IN SELECT value FROM jsonb_array_elements(COALESCE(_goals, '[]'::jsonb))
  LOOP
    IF jsonb_typeof(item) <> 'object' THEN
      RAISE EXCEPTION 'invalid goal entry';
    END IF;
    goal_name := BTRIM(item->>'name');
    goal_target := (item->>'target')::numeric;
    goal_saved := COALESCE((item->>'saved')::numeric, 0);
    goal_deadline := NULLIF(item->>'deadline', '')::date;
    IF goal_name IS NULL OR goal_name = '' OR length(goal_name) > 160
       OR goal_target <= 0 OR goal_target > 9999999999
       OR goal_saved < 0 OR goal_saved > 9999999999 THEN
      RAISE EXCEPTION 'invalid goal entry';
    END IF;
    INSERT INTO public.savings_goals
      (user_id, name, target_amount, saved_amount, deadline)
    VALUES (uid, goal_name, goal_target, goal_saved, goal_deadline);
  END LOOP;

  INSERT INTO public.profiles (id, name, email, college, course, year, phone, lifestyle, accommodation)
  VALUES (
    uid,
    left(BTRIM(COALESCE(_profile->>'name', '')), 160),
    left(BTRIM(COALESCE(_profile->>'email', '')), 320),
    left(BTRIM(COALESCE(_profile->>'college', '')), 160),
    left(BTRIM(COALESCE(_profile->>'course', '')), 160),
    left(BTRIM(COALESCE(_profile->>'year', '')), 80),
    left(BTRIM(COALESCE(_profile->>'phone', '')), 80),
    left(BTRIM(COALESCE(_profile->>'lifestyle', '')), 80),
    left(BTRIM(COALESCE(_profile->>'accommodation', '')), 80)
  )
  ON CONFLICT (id) DO UPDATE SET
    name = CASE WHEN profiles.name = '' THEN EXCLUDED.name ELSE profiles.name END,
    email = CASE WHEN profiles.email = '' THEN EXCLUDED.email ELSE profiles.email END,
    college = CASE WHEN profiles.college = '' THEN EXCLUDED.college ELSE profiles.college END,
    course = CASE WHEN profiles.course = '' THEN EXCLUDED.course ELSE profiles.course END,
    year = CASE WHEN profiles.year = '' THEN EXCLUDED.year ELSE profiles.year END,
    phone = CASE WHEN profiles.phone = '' THEN EXCLUDED.phone ELSE profiles.phone END,
    lifestyle = CASE WHEN profiles.lifestyle = '' THEN EXCLUDED.lifestyle ELSE profiles.lifestyle END,
    accommodation = CASE WHEN profiles.accommodation = '' THEN EXCLUDED.accommodation ELSE profiles.accommodation END;

  RETURN NEXT;
END;
$function$;

REVOKE ALL ON FUNCTION public.import_guest_budget(uuid, jsonb, jsonb, jsonb, jsonb, date, numeric, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_guest_budget(uuid, jsonb, jsonb, jsonb, jsonb, date, numeric, date) TO authenticated, service_role;