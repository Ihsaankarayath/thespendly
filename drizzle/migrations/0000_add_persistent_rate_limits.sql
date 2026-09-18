CREATE TABLE private.rate_limit_buckets (
  bucket_key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 1 CHECK (request_count > 0)
);

CREATE INDEX rate_limit_buckets_window_started_at_idx
  ON private.rate_limit_buckets (window_started_at);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  _bucket_key text,
  _limit integer,
  _window_seconds integer
)
RETURNS TABLE (allowed boolean, retry_after integer)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  _now timestamptz := clock_timestamp();
  _window_started_at timestamptz;
  _request_count integer;
BEGIN
  IF _bucket_key IS NULL OR length(_bucket_key) < 1 OR length(_bucket_key) > 200 THEN
    RAISE EXCEPTION 'Invalid rate-limit key';
  END IF;
  IF _limit < 1 OR _limit > 10000 OR _window_seconds < 1 OR _window_seconds > 604800 THEN
    RAISE EXCEPTION 'Invalid rate-limit configuration';
  END IF;

  INSERT INTO private.rate_limit_buckets AS buckets (
    bucket_key,
    window_started_at,
    request_count
  )
  VALUES (_bucket_key, _now, 1)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    window_started_at = CASE
      WHEN buckets.window_started_at + make_interval(secs => _window_seconds) <= _now
        THEN _now
      ELSE buckets.window_started_at
    END,
    request_count = CASE
      WHEN buckets.window_started_at + make_interval(secs => _window_seconds) <= _now
        THEN 1
      ELSE LEAST(buckets.request_count + 1, _limit + 1)
    END
  RETURNING window_started_at, request_count
  INTO _window_started_at, _request_count;

  IF random() < 0.01 THEN
    DELETE FROM private.rate_limit_buckets
    WHERE window_started_at < _now - interval '8 days';
  END IF;

  allowed := _request_count <= _limit;
  retry_after := CASE
    WHEN allowed THEN 0
    ELSE GREATEST(
      1,
      CEIL(EXTRACT(EPOCH FROM (
        _window_started_at + make_interval(secs => _window_seconds) - _now
      )))::integer
    )
  END;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON TABLE private.rate_limit_buckets FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.rate_limit_buckets TO service_role;

REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) TO service_role;