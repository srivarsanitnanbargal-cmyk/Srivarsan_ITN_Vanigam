import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Certificate lookup for /verify.
 *
 * Runs server-side only. The browser never receives a Supabase key and never
 * talks to Supabase directly.
 */

export interface CertificateRecord {
  number: string;
  holderName: string;
  programme: string;
  duration: string;
  issuedOn: string;
}

export type VerifyOutcome =
  | { status: 'idle' }
  | { status: 'found'; record: CertificateRecord }
  | { status: 'not-found'; query: string }
  | { status: 'rate-limited' }
  | { status: 'unconfigured' }
  | { status: 'error' };

const RATE_LIMIT = 20;
const RATE_WINDOW_SECONDS = 300;

/** Longest sensible certificate number; anything beyond this is not a lookup. */
const MAX_INPUT = 64;

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  const url = import.meta.env.SUPABASE_URL;
  const key = import.meta.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/**
 * Reduce a certificate number to its comparison key.
 *
 * Matches the `number_key` generated column in supabase/schema.sql: uppercase,
 * with every non-alphanumeric character removed. Someone reading a number off a
 * printed certificate may type spaces instead of hyphens, or their keyboard may
 * produce an en-dash; all of it lands on the same key.
 */
export function normaliseNumber(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/** Present the number the way it is printed, whatever the visitor typed. */
export function tidyForDisplay(input: string): string {
  return input.trim().replace(/\s+/g, ' ').slice(0, MAX_INPUT);
}

/**
 * SHA-256 of salt + IP. The raw address is never stored: it is personal data
 * under the DPDP Act and the rate limiter only needs a stable opaque key.
 */
async function hashIp(ip: string): Promise<string> {
  const salt = import.meta.env.VERIFY_IP_SALT ?? '';
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function withinRateLimit(supabase: SupabaseClient, ip: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('check_verify_rate_limit', {
      p_ip_hash: await hashIp(ip),
      p_limit: RATE_LIMIT,
      p_window_seconds: RATE_WINDOW_SECONDS,
    });
    // Fail open on an error talking to the limiter. A limiter outage should not
    // take down certificate verification for legitimate visitors; the lookup
    // itself is a single indexed read.
    if (error) return true;
    return data !== false;
  } catch {
    return true;
  }
}

export async function verifyCertificate(rawInput: string, ip: string): Promise<VerifyOutcome> {
  const query = tidyForDisplay(rawInput);
  const key = normaliseNumber(query);
  if (!key) return { status: 'idle' };
  if (key.length > MAX_INPUT) return { status: 'not-found', query };

  const supabase = getClient();
  if (!supabase) return { status: 'unconfigured' };

  if (!(await withinRateLimit(supabase, ip))) return { status: 'rate-limited' };

  try {
    // RLS restricts this to non-revoked rows, so a revoked certificate returns
    // nothing and is reported as "no record" — no extra filter to forget here.
    const { data, error } = await supabase
      .from('certificates')
      .select('number, holder_name, programme, duration, issued_on')
      .eq('number_key', key)
      .maybeSingle();

    if (error) return { status: 'error' };
    if (!data) return { status: 'not-found', query };

    return {
      status: 'found',
      record: {
        number: data.number,
        holderName: data.holder_name,
        programme: data.programme,
        duration: data.duration,
        issuedOn: data.issued_on,
      },
    };
  } catch {
    return { status: 'error' };
  }
}

/** "02 August 2026" from a Postgres date. */
export function formatIssuedOn(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}
