// A small "too many requests" guard for the server code (newsletter, admin refresh).
// It keeps the count in the server's memory, so it is a first barrier against floods.
// (The database has its own limits for sign-ups, see supabase/security.sql.)

type Hit = { count: number; resetAt: number };
const hits = new Map<string, Hit>();

export function tooMany(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();

  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }

  const hit = hits.get(key);
  if (!hit || hit.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  hit.count += 1;
  return hit.count > max;
}

// The visitor's address, as the host (Netlify) reports it.
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-nf-client-connection-ip") ||
    headers.get("cf-connecting-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
