ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS source text;
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_source_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_source_check CHECK (source IS NULL OR source IN ('voice','manual'));