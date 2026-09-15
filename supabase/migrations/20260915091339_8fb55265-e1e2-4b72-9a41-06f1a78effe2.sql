REVOKE ALL ON FUNCTION public.ensure_current_month_budget(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_current_month_budget(integer, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_monthly_summary(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_monthly_summary(integer, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_recurring_transaction() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.validate_financial_record_references()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.category_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.categories c
    WHERE c.id = NEW.category_id
      AND (c.user_id IS NULL OR c.user_id = NEW.user_id)
  ) THEN
    RAISE EXCEPTION 'category must be shared or owned by the same user';
  END IF;

  IF NEW.subcategory_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.subcategories s
    WHERE s.id = NEW.subcategory_id
      AND s.category_id = NEW.category_id
      AND (s.user_id IS NULL OR s.user_id = NEW.user_id)
  ) THEN
    RAISE EXCEPTION 'subcategory must match the category and be shared or owned by the same user';
  END IF;

  IF NEW.income_source_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.income_sources i
    WHERE i.id = NEW.income_source_id
      AND (i.user_id IS NULL OR i.user_id = NEW.user_id)
  ) THEN
    RAISE EXCEPTION 'income source must be shared or owned by the same user';
  END IF;

  IF TG_TABLE_NAME = 'transactions'
     AND NEW.recurring_transaction_id IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM public.recurring_transactions r
       WHERE r.id = NEW.recurring_transaction_id
         AND r.user_id = NEW.user_id
     ) THEN
    RAISE EXCEPTION 'recurring transaction must be owned by the same user';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_financial_record_references() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER validate_transaction_references_trg
BEFORE INSERT OR UPDATE OF user_id, category_id, subcategory_id, income_source_id, recurring_transaction_id
ON public.transactions
FOR EACH ROW EXECUTE FUNCTION public.validate_financial_record_references();

CREATE TRIGGER validate_recurring_transaction_references_trg
BEFORE INSERT OR UPDATE OF user_id, category_id, subcategory_id, income_source_id
ON public.recurring_transactions
FOR EACH ROW EXECUTE FUNCTION public.validate_financial_record_references();