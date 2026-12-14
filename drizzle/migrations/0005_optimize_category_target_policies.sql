DROP POLICY "Users can view their own category targets" ON public.category_monthly_targets;
CREATE POLICY "Users can view their own category targets"
  ON public.category_monthly_targets FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY "Users can create their own category targets" ON public.category_monthly_targets;
CREATE POLICY "Users can create their own category targets"
  ON public.category_monthly_targets FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY "Users can update their own category targets" ON public.category_monthly_targets;
CREATE POLICY "Users can update their own category targets"
  ON public.category_monthly_targets FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

DROP POLICY "Users can delete their own category targets" ON public.category_monthly_targets;
CREATE POLICY "Users can delete their own category targets"
  ON public.category_monthly_targets FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));