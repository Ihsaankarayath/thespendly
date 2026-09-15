CREATE TABLE private.monthly_report_tokens (
  token uuid PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);

CREATE OR REPLACE FUNCTION public.consume_monthly_report_token(_token uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
  consumed boolean;
BEGIN
  UPDATE private.monthly_report_tokens
  SET consumed_at = now()
  WHERE token = _token
    AND consumed_at IS NULL
    AND expires_at > now()
  RETURNING true INTO consumed;

  RETURN COALESCE(consumed, false);
END;
$$;

REVOKE ALL ON FUNCTION public.consume_monthly_report_token(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_monthly_report_token(uuid) TO service_role;

CREATE OR REPLACE FUNCTION private.dispatch_monthly_report()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, net
AS $$
DECLARE
  report_token uuid := gen_random_uuid();
  request_id bigint;
BEGIN
  DELETE FROM private.monthly_report_tokens
  WHERE expires_at <= now() OR consumed_at IS NOT NULL;

  INSERT INTO private.monthly_report_tokens (token, expires_at)
  VALUES (report_token, now() + interval '15 minutes');

  SELECT net.http_post(
    url := 'https://project--a4304c7a-c8ab-4b04-a893-92bb79af04e2.lovable.app/api/public/hooks/monthly-report',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Report-Token', report_token::text
    ),
    body := '{}'::jsonb
  ) INTO request_id;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION private.dispatch_monthly_report() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.dispatch_monthly_report() TO service_role;

SELECT cron.unschedule(3);
SELECT cron.schedule(
  'spendly-monthly-report',
  '0 17 28-31 * *',
  $cron$
  select case
    when (CURRENT_DATE + interval '1 day')::date = (date_trunc('month', CURRENT_DATE) + interval '1 month')::date
    then private.dispatch_monthly_report()
  end;
  $cron$
);