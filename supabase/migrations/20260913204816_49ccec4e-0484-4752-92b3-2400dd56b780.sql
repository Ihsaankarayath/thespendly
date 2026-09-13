CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.get_peer_category_averages_impl(_year integer, _month integer)
RETURNS TABLE(category text, avg_amount numeric, student_count integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;
  IF _year IS NULL OR _month IS NULL OR _month < 1 OR _month > 12
     OR _year < 2000 OR _year > 2100 THEN
    RAISE EXCEPTION 'invalid period';
  END IF;

  RETURN QUERY
  WITH per_user AS (
    SELECT t.user_id, COALESCE(c.name, 'Uncategorised') AS cat, SUM(t.amount) AS total
    FROM public.transactions t
    JOIN public.profiles p ON p.id = t.user_id AND p.share_anonymous_stats
    LEFT JOIN public.categories c ON c.id = t.category_id
    WHERE t.type = 'expense'
      AND EXTRACT(YEAR FROM t.occurred_on) = _year
      AND EXTRACT(MONTH FROM t.occurred_on) = _month
    GROUP BY t.user_id, COALESCE(c.name, 'Uncategorised')
  )
  SELECT pu.cat, ROUND(AVG(pu.total), 2), COUNT(DISTINCT pu.user_id)::int
  FROM per_user pu
  GROUP BY pu.cat
  HAVING COUNT(DISTINCT pu.user_id) >= 3
  ORDER BY pu.cat;
END;
$$;

REVOKE ALL ON FUNCTION private.get_peer_category_averages_impl(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.get_peer_category_averages_impl(integer, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_peer_category_averages(_year integer, _month integer)
RETURNS TABLE(category text, avg_amount numeric, student_count integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, private
AS $$
  SELECT * FROM private.get_peer_category_averages_impl(_year, _month);
$$;

REVOKE ALL ON FUNCTION public.get_peer_category_averages(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_peer_category_averages(integer, integer) TO authenticated, service_role;