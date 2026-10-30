INSERT INTO public.categories (user_id, name, is_default, sort_order)
SELECT NULL, 'Sports', true, 10
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE user_id IS NULL AND name = 'Sports');

INSERT INTO public.subcategories (category_id, user_id, name, is_default, sort_order)
SELECT c.id, NULL, v.name, true, v.ord
FROM public.categories c
CROSS JOIN (VALUES ('Turf & Court Bookings',1),('Equipment & Gear',2),('Tournament & Match Fees',3),('Coaching & Training',4),('Club & Venue Memberships',5),('Other Sports',6),('General',7)) AS v(name, ord)
WHERE c.user_id IS NULL AND c.name = 'Sports'
AND NOT EXISTS (SELECT 1 FROM public.subcategories s WHERE s.category_id = c.id AND s.name = v.name);

UPDATE public.transactions t
SET category_id = sc.category_id, subcategory_id = sc.id, description = 'Equipment & Gear'
FROM public.subcategories old, public.subcategories sc
JOIN public.categories c ON c.id = sc.category_id AND c.user_id IS NULL AND c.name = 'Sports'
WHERE old.name = 'Sports Equipment' AND old.user_id IS NULL
AND t.subcategory_id = old.id AND sc.name = 'Equipment & Gear';

UPDATE public.recurring_transactions t
SET category_id = sc.category_id, subcategory_id = sc.id, description = 'Equipment & Gear'
FROM public.subcategories old, public.subcategories sc
JOIN public.categories c ON c.id = sc.category_id AND c.user_id IS NULL AND c.name = 'Sports'
WHERE old.name = 'Sports Equipment' AND old.user_id IS NULL
AND t.subcategory_id = old.id AND sc.name = 'Equipment & Gear';

DELETE FROM public.subcategories s
WHERE s.name = 'Sports Equipment' AND s.user_id IS NULL
AND NOT EXISTS (SELECT 1 FROM public.transactions t WHERE t.subcategory_id = s.id)
AND NOT EXISTS (SELECT 1 FROM public.recurring_transactions r WHERE r.subcategory_id = s.id);