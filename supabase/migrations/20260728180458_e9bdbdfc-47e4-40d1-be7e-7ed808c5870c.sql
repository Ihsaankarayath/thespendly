-- ============ helper: updated_at ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ enums ============
CREATE TYPE public.transaction_type AS ENUM ('income', 'expense');
CREATE TYPE public.recurrence_frequency AS ENUM ('weekly', 'monthly', 'yearly');

-- ============ profiles ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ categories ============
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX categories_default_name_key ON public.categories (name) WHERE user_id IS NULL;
CREATE UNIQUE INDEX categories_user_name_key ON public.categories (user_id, name) WHERE user_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone signed in can view default or own categories" ON public.categories FOR SELECT TO authenticated USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Users can create their own categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own categories" ON public.categories FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own categories" ON public.categories FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ subcategories ============
CREATE TABLE public.subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX subcategories_category_id_idx ON public.subcategories (category_id);
CREATE UNIQUE INDEX subcategories_default_name_key ON public.subcategories (category_id, name) WHERE user_id IS NULL;
CREATE UNIQUE INDEX subcategories_user_name_key ON public.subcategories (user_id, category_id, name) WHERE user_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subcategories TO authenticated;
GRANT ALL ON public.subcategories TO service_role;
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone signed in can view default or own subcategories" ON public.subcategories FOR SELECT TO authenticated USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Users can create their own subcategories" ON public.subcategories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own subcategories" ON public.subcategories FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own subcategories" ON public.subcategories FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_subcategories_updated_at BEFORE UPDATE ON public.subcategories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ income_sources ============
CREATE TABLE public.income_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX income_sources_default_name_key ON public.income_sources (name) WHERE user_id IS NULL;
CREATE UNIQUE INDEX income_sources_user_name_key ON public.income_sources (user_id, name) WHERE user_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.income_sources TO authenticated;
GRANT ALL ON public.income_sources TO service_role;
ALTER TABLE public.income_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone signed in can view default or own income sources" ON public.income_sources FOR SELECT TO authenticated USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Users can create their own income sources" ON public.income_sources FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own income sources" ON public.income_sources FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own income sources" ON public.income_sources FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_income_sources_updated_at BEFORE UPDATE ON public.income_sources FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ transactions ============
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  type public.transaction_type NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  subcategory_id UUID REFERENCES public.subcategories(id) ON DELETE SET NULL,
  income_source_id UUID REFERENCES public.income_sources(id) ON DELETE SET NULL,
  description TEXT,
  occurred_on DATE NOT NULL DEFAULT CURRENT_DATE,
  recurring_transaction_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX transactions_user_date_idx ON public.transactions (user_id, occurred_on DESC);
CREATE INDEX transactions_user_type_idx ON public.transactions (user_id, type);
CREATE INDEX transactions_category_idx ON public.transactions (category_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own transactions" ON public.transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own transactions" ON public.transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own transactions" ON public.transactions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own transactions" ON public.transactions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ recurring_transactions ============
CREATE TABLE public.recurring_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  type public.transaction_type NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  subcategory_id UUID REFERENCES public.subcategories(id) ON DELETE SET NULL,
  income_source_id UUID REFERENCES public.income_sources(id) ON DELETE SET NULL,
  description TEXT,
  frequency public.recurrence_frequency NOT NULL,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  next_run_on DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX recurring_transactions_user_idx ON public.recurring_transactions (user_id);
CREATE INDEX recurring_transactions_due_idx ON public.recurring_transactions (next_run_on) WHERE is_active;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recurring_transactions TO authenticated;
GRANT ALL ON public.recurring_transactions TO service_role;
ALTER TABLE public.recurring_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own recurring transactions" ON public.recurring_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own recurring transactions" ON public.recurring_transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own recurring transactions" ON public.recurring_transactions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own recurring transactions" ON public.recurring_transactions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_recurring_transactions_updated_at BEFORE UPDATE ON public.recurring_transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_recurring_fk
  FOREIGN KEY (recurring_transaction_id) REFERENCES public.recurring_transactions(id) ON DELETE SET NULL;

-- validation trigger (not CHECK) for date ordering
CREATE OR REPLACE FUNCTION public.validate_recurring_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.end_date IS NOT NULL AND NEW.end_date < NEW.start_date THEN
    RAISE EXCEPTION 'end_date must be on or after start_date';
  END IF;
  IF NEW.next_run_on < NEW.start_date THEN
    NEW.next_run_on := NEW.start_date;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_recurring_transaction_trg
BEFORE INSERT OR UPDATE ON public.recurring_transactions
FOR EACH ROW EXECUTE FUNCTION public.validate_recurring_transaction();

-- ============ monthly_budgets ============
CREATE TABLE public.monthly_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year SMALLINT NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  total_budget NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_budget >= 0),
  savings_target NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (savings_target >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, year, month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_budgets TO authenticated;
GRANT ALL ON public.monthly_budgets TO service_role;
ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own budgets" ON public.monthly_budgets FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own budgets" ON public.monthly_budgets FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own budgets" ON public.monthly_budgets FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own budgets" ON public.monthly_budgets FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_monthly_budgets_updated_at BEFORE UPDATE ON public.monthly_budgets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ savings_goals ============
CREATE TABLE public.savings_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount > 0),
  saved_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (saved_amount >= 0),
  deadline DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX savings_goals_user_idx ON public.savings_goals (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_goals TO authenticated;
GRANT ALL ON public.savings_goals TO service_role;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own savings goals" ON public.savings_goals FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own savings goals" ON public.savings_goals FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own savings goals" ON public.savings_goals FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own savings goals" ON public.savings_goals FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_savings_goals_updated_at BEFORE UPDATE ON public.savings_goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ seed default categories / subcategories / income sources ============
INSERT INTO public.categories (name, is_default, sort_order) VALUES
  ('Accommodation', true, 1),
  ('Food', true, 2),
  ('Transport', true, 3),
  ('Bills', true, 4),
  ('Education', true, 5),
  ('Personal', true, 6),
  ('Entertainment', true, 7),
  ('Emergency', true, 8);

INSERT INTO public.subcategories (category_id, name, is_default, sort_order)
SELECT c.id, s.name, true, s.ord
FROM (VALUES
  ('Accommodation','PG Rent',1),('Accommodation','Hostel Fee',2),('Accommodation','Electricity',3),
  ('Food','Mess',1),('Food','Restaurants',2),('Food','Groceries',3),('Food','Snacks',4),
  ('Transport','Metro',1),('Transport','BMTC Bus',2),('Transport','Auto',3),('Transport','Fuel',4),
  ('Bills','Mobile Recharge',1),('Bills','Internet',2),('Bills','OTT Subscriptions',3),
  ('Education','Books',1),('Education','Stationery',2),('Education','Lab Fees',3),('Education','Online Courses',4),
  ('Personal','Shopping',1),('Personal','Clothes',2),('Personal','Haircut',3),
  ('Entertainment','Movies',1),('Entertainment','Cafés',2),('Entertainment','Trips',3),('Entertainment','Gaming',4),
  ('Emergency','Medicine',1),('Emergency','Hospital',2),('Emergency','Unexpected',3)
) AS s(cat, name, ord)
JOIN public.categories c ON c.name = s.cat AND c.user_id IS NULL;

INSERT INTO public.income_sources (name, is_default, sort_order) VALUES
  ('Allowance', true, 1),
  ('Scholarship', true, 2),
  ('Money from Parents', true, 3),
  ('Part-time Income', true, 4);

-- ============ recurring transaction generator ============
CREATE OR REPLACE FUNCTION public.generate_due_recurring_transactions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r RECORD;
  created_count INTEGER := 0;
  guard INTEGER;
BEGIN
  FOR r IN
    SELECT * FROM public.recurring_transactions
    WHERE is_active AND next_run_on <= CURRENT_DATE
  LOOP
    guard := 0;
    WHILE r.next_run_on <= CURRENT_DATE
      AND (r.end_date IS NULL OR r.next_run_on <= r.end_date)
      AND guard < 500
    LOOP
      INSERT INTO public.transactions
        (user_id, amount, type, category_id, subcategory_id, income_source_id, description, occurred_on, recurring_transaction_id)
      VALUES
        (r.user_id, r.amount, r.type, r.category_id, r.subcategory_id, r.income_source_id, r.description, r.next_run_on, r.id);
      created_count := created_count + 1;
      guard := guard + 1;
      r.next_run_on := CASE r.frequency
        WHEN 'weekly' THEN r.next_run_on + INTERVAL '1 week'
        WHEN 'monthly' THEN r.next_run_on + INTERVAL '1 month'
        ELSE r.next_run_on + INTERVAL '1 year'
      END::DATE;
    END LOOP;

    UPDATE public.recurring_transactions
    SET next_run_on = r.next_run_on,
        is_active = CASE WHEN r.end_date IS NOT NULL AND r.next_run_on > r.end_date THEN false ELSE is_active END
    WHERE id = r.id;
  END LOOP;

  RETURN created_count;
END;
$$;
REVOKE ALL ON FUNCTION public.generate_due_recurring_transactions() FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule(
  'spendly-generate-recurring',
  '10 0 * * *',
  $$SELECT public.generate_due_recurring_transactions();$$
);

-- ============ dashboard helper: monthly summary ============
CREATE OR REPLACE FUNCTION public.get_monthly_summary(_year INTEGER, _month INTEGER)
RETURNS TABLE (
  total_income NUMERIC,
  total_expenses NUMERIC,
  remaining NUMERIC,
  total_budget NUMERIC,
  savings_target NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'income'), 0),
    COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'expense'), 0),
    COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'income'), 0)
      - COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'expense'), 0),
    COALESCE(MAX(b.total_budget), 0),
    COALESCE(MAX(b.savings_target), 0)
  FROM public.transactions t
  FULL OUTER JOIN public.monthly_budgets b
    ON b.user_id = t.user_id AND b.year = _year AND b.month = _month
  WHERE (t.id IS NULL OR (
      t.user_id = auth.uid()
      AND EXTRACT(YEAR FROM t.occurred_on) = _year
      AND EXTRACT(MONTH FROM t.occurred_on) = _month))
    AND (b.id IS NULL OR b.user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.get_monthly_summary(INTEGER, INTEGER) TO authenticated;