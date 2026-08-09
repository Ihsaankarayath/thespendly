-- Cron/trigger-only SECURITY DEFINER functions: not callable via the API.
REVOKE ALL ON FUNCTION public.carry_forward_monthly_budgets() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.carry_forward_monthly_budgets() TO postgres, service_role;

REVOKE ALL ON FUNCTION public.generate_due_recurring_transactions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_due_recurring_transactions() TO postgres, service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, service_role, supabase_auth_admin;