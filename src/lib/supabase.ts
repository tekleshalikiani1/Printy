import { createClient } from '@supabase/supabase-js'

// Only the public URL and anon key belong in the browser. The service-role key must never be
// set as a VITE_* variable (everything prefixed VITE_ ships to the client).
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && anonKey ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null

/** 'supabase' when env vars are set, otherwise the in-browser demo store. */
export const BACKEND: 'supabase' | 'demo' = supabase ? 'supabase' : 'demo'
