// Web Push addresses the server and the send command will contact: only the browsers' own push services, over https,
// on the default port, never an IP address or an internal host. The database checks the same rule on subscribe
// (public.push_endpoint_ok in supabase/migrations/20261206000000_hardening.sql).
const HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /^[a-z0-9-]+\.push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];

export function pushEndpointOk(endpoint: unknown): boolean {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  let u: URL;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== "https:" || u.port !== "" || u.username || u.password) return false;
  return HOSTS.some((h) => h.test(u.hostname));
}
