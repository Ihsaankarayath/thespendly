DO $$
DECLARE s uuid; p uuid; pg uuid;
BEGIN
  SELECT id INTO s FROM public.categories WHERE name='Splurge' AND user_id IS NULL LIMIT 1;
  SELECT id INTO p FROM public.categories WHERE name='Personal' AND user_id IS NULL LIMIT 1;
  SELECT id INTO pg FROM public.subcategories WHERE category_id=p AND name='General' AND user_id IS NULL LIMIT 1;
  IF s IS NOT NULL THEN
    UPDATE public.transactions SET category_id=p, subcategory_id=pg WHERE category_id=s;
    UPDATE public.recurring_transactions SET category_id=p, subcategory_id=pg WHERE category_id=s;
    DELETE FROM public.subcategories WHERE category_id=s;
    DELETE FROM public.categories WHERE id=s;
  END IF;
  INSERT INTO public.category_monthly_targets (user_id, month, category, monthly_limit)
    SELECT t.user_id, t.month, 'Personal', t.monthly_limit FROM public.category_monthly_targets t
    WHERE t.category='Splurge' AND NOT EXISTS (SELECT 1 FROM public.category_monthly_targets x WHERE x.user_id=t.user_id AND x.month=t.month AND x.category='Personal');
  DELETE FROM public.category_monthly_targets WHERE category='Splurge';
END $$;