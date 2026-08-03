ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS share_anonymous_stats boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.get_peer_category_averages(_year integer, _month integer)
RETURNS TABLE(category text, avg_amount numeric, student_count integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH per_user AS (
    SELECT t.user_id, COALESCE(c.name, 'Uncategorised') AS category, SUM(t.amount) AS total
    FROM public.transactions t
    JOIN public.profiles p ON p.id = t.user_id AND p.share_anonymous_stats
    LEFT JOIN public.categories c ON c.id = t.category_id
    WHERE t.type = 'expense'
      AND EXTRACT(YEAR FROM t.occurred_on) = _year
      AND EXTRACT(MONTH FROM t.occurred_on) = _month
    GROUP BY t.user_id, COALESCE(c.name, 'Uncategorised')
  )
  SELECT category,
         ROUND(AVG(total), 2) AS avg_amount,
         COUNT(DISTINCT user_id)::int AS student_count
  FROM per_user
  GROUP BY category
  HAVING COUNT(DISTINCT user_id) >= 1
  ORDER BY category;
$$;

REVOKE ALL ON FUNCTION public.get_peer_category_averages(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_peer_category_averages(integer, integer) TO authenticated;