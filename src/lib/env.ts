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
