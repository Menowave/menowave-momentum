export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  // Real answers allowed from Dec 21 2026 (Suzi): Privacy Policy, Terms and Health Data Notice are live.
  // The old NEXT_PUBLIC_BETA_SYNTHETIC_ONLY variable no longer turns the sample-answers banner on.
  syntheticOnly: false,
};

// Addresses this app is served at. Stripe sends a member back to the address she started on,
// so a tester on the old vercel.app address stays signed in (sign-ins are kept per address).
const APP_HOSTS = new Set(["app.menowave.org", "menowave-momentum.vercel.app", "localhost:3000", "127.0.0.1:3000"]);

export function siteFor(req: Request): string {
  const u = new URL(req.url);
  return APP_HOSTS.has(u.host) ? u.origin : env.siteUrl;
}

/** Same as siteFor, for server actions: the app address she is using right now (from the Host header). */
export function siteForHost(host: string | null): string {
  if (!host || !APP_HOSTS.has(host)) return env.siteUrl;
  return host.startsWith("localhost") || host.startsWith("127.") ? `http://${host}` : `https://${host}`;
}
