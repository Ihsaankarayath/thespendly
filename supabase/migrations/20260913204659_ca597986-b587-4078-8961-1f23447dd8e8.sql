INSERT INTO public.subcategories (category_id, name, is_default, sort_order)
SELECT c.id, 'Matches', true, 5
FROM public.categories AS c
WHERE c.name = 'Entertainment'
  AND c.user_id IS NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.subcategories AS s
    WHERE s.category_id = c.id
      AND s.name = 'Matches'
  );