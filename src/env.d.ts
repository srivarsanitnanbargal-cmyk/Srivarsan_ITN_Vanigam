interface ImportMetaEnv {
  /** Supabase project URL, e.g. https://xxxx.supabase.co */
  readonly SUPABASE_URL?: string;
  /**
   * Anon key. Server-side only — it is never sent to the browser. The app
   * deliberately does not hold the service role key: RLS then guarantees that
   * revoked certificates cannot be read even if this key leaks.
   */
  readonly SUPABASE_ANON_KEY?: string;
  /** Secret salt for hashing caller IPs before they reach the rate-limit table. */
  readonly VERIFY_IP_SALT?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
