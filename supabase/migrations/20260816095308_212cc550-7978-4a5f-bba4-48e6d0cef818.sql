CREATE TABLE public.welcome_emails (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  error TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.welcome_emails TO authenticated;
GRANT ALL ON public.welcome_emails TO service_role;

ALTER TABLE public.welcome_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own welcome email log"
ON public.welcome_emails FOR SELECT TO authenticated
USING (auth.uid() = user_id);