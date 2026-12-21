CREATE OR REPLACE FUNCTION public.validate_exact_money() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE field_name text; field_value numeric;
BEGIN
  FOREACH field_name IN ARRAY TG_ARGV LOOP
    field_value := (to_jsonb(NEW)->>field_name)::numeric;
    IF field_value IS NULL THEN CONTINUE; END IF;
    IF field_value::text IN ('NaN', 'Infinity', '-Infinity') OR field_value < 0 THEN
      RAISE EXCEPTION 'Money must be a finite non-negative amount';
    END IF;
    IF field_name = 'amount' AND field_value <= 0 THEN
      RAISE EXCEPTION 'Expense and income entries must be greater than zero';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_exact_money BEFORE INSERT OR UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.validate_exact_money('amount');
CREATE TRIGGER validate_exact_money BEFORE INSERT OR UPDATE ON public.recurring_transactions FOR EACH ROW EXECUTE FUNCTION public.validate_exact_money('amount');
CREATE TRIGGER validate_exact_money BEFORE INSERT OR UPDATE ON public.monthly_budgets FOR EACH ROW EXECUTE FUNCTION public.validate_exact_money('total_budget','savings_target','next_bill','restaurant_plan');
CREATE TRIGGER validate_exact_money BEFORE INSERT OR UPDATE ON public.savings_goals FOR EACH ROW EXECUTE FUNCTION public.validate_exact_money('target_amount','saved_amount');
CREATE TRIGGER validate_exact_money BEFORE INSERT OR UPDATE ON public.category_monthly_targets FOR EACH ROW EXECUTE FUNCTION public.validate_exact_money('monthly_limit');
COMMENT ON COLUMN public.transactions.amount IS 'Exact INR numeric(12,2); client calculations use whole paise. Existing values are unchanged.';
COMMENT ON COLUMN public.recurring_transactions.amount IS 'Exact INR numeric(12,2); client calculations use whole paise.';
COMMENT ON COLUMN public.monthly_budgets.total_budget IS 'Exact INR numeric(12,2); client calculations use whole paise.';
COMMENT ON COLUMN public.monthly_budgets.savings_target IS 'Exact INR numeric(12,2); client calculations use whole paise.';
COMMENT ON COLUMN public.monthly_budgets.next_bill IS 'Exact INR numeric(12,2); client calculations use whole paise.';
COMMENT ON COLUMN public.monthly_budgets.restaurant_plan IS 'Exact INR numeric(14,2); client calculations use whole paise.';
COMMENT ON COLUMN public.savings_goals.target_amount IS 'Exact INR numeric(12,2); client calculations use whole paise.';
COMMENT ON COLUMN public.savings_goals.saved_amount IS 'Exact INR numeric(12,2); client calculations use whole paise.';
COMMENT ON COLUMN public.category_monthly_targets.monthly_limit IS 'Exact INR numeric(14,2); client calculations use whole paise.';