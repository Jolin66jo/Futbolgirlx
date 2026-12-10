import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

export function createSupabaseClient(
  url: string | undefined = import.meta.env.VITE_SUPABASE_URL,
  anonKey: string | undefined = import.meta.env.VITE_SUPABASE_ANON_KEY,
): SupabaseClient {
  if (!url || !anonKey) {
    const missing = [
      !url && 'VITE_SUPABASE_URL',
      !anonKey && 'VITE_SUPABASE_ANON_KEY',
    ].filter(Boolean);
    throw new Error(`Missing required Supabase environment variable(s): ${missing.join(', ')}`);
  }
  return createClient(url, anonKey);
}

export function getSupabaseClient(): SupabaseClient {
  client ??= createSupabaseClient();
  return client;
}
