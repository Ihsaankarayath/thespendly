import { createHmac } from "node:crypto";

export type RateLimitRule = {
  name: string;
  limit: number;
  windowSeconds: number;
};

export type RateLimitResult = {
  allowed: boolean;
  retryAfter: number;
};

function hashIdentifier(identifier: string): string {
  const secret = process.env["LOVABLE_API_KEY"] ?? process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Rate limiting is not configured");
  return createHmac("sha256", secret).update(identifier).digest("hex");
}

export function requestAddress(request: Request): string {
  const cloudflareAddress = request.headers.get("cf-connecting-ip")?.trim();
  if (cloudflareAddress) return cloudflareAddress;

  const forwardedAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedAddress) return forwardedAddress;

  return "unknown";
}

export async function consumeRateLimit(
  rule: RateLimitRule,
  identifier: string,
): Promise<RateLimitResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const bucketKey = `${rule.name}:${hashIdentifier(identifier)}`;
  const { data, error } = await supabaseAdmin.rpc("consume_rate_limit", {
    _bucket_key: bucketKey,
    _limit: rule.limit,
    _window_seconds: rule.windowSeconds,
  });

  if (error) {
    console.error("Rate limit check failed", { rule: rule.name, error: error.message });
    throw new Error("Request protection is temporarily unavailable");
  }

  const result = data?.[0];
  if (!result) throw new Error("Request protection returned no result");

  return {
    allowed: result.allowed,
    retryAfter: Math.max(0, result.retry_after),
  };
}

export async function enforceRateLimit(
  rule: RateLimitRule,
  identifier: string,
  message = "Too many requests — please try again later.",
): Promise<void> {
  const result = await consumeRateLimit(rule, identifier);
  if (!result.allowed) throw new Error(`${message} Retry in ${result.retryAfter} seconds.`);
}

export function rateLimitedResponse(retryAfter: number): Response {
  return Response.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, retryAfter)),
        "Cache-Control": "no-store",
      },
    },
  );
}