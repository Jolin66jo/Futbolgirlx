import { describe, expect, it } from 'vitest';
import { createSupabaseClient } from './supabase';

describe('Supabase configuration', () => {
  it('reports both required environment variables when they are missing', () => {
    expect(() => createSupabaseClient('', '')).toThrow(
      'Missing required Supabase environment variable(s): VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY',
    );
  });

  it('reports the specific missing environment variable', () => {
    expect(() => createSupabaseClient('https://example.supabase.co', '')).toThrow('VITE_SUPABASE_ANON_KEY');
  });
});
