import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://qamghebiduqcidgwfflu.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_0l-ktIzPw9OuSa9borEjoQ_H6u2wbU8';
const DEFAULT_CHECKOUT_FUNCTION_URL =
  'https://qamghebiduqcidgwfflu.supabase.co/functions/v1/create-checkout';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY;

export const CHECKOUT_FUNCTION_URL =
  import.meta.env.VITE_CHECKOUT_FUNCTION_URL?.trim() ||
  DEFAULT_CHECKOUT_FUNCTION_URL;

export const DEMO_FUNCTION_URL =
  import.meta.env.VITE_DEMO_FUNCTION_URL?.trim() || '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
