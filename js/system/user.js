import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

const configured =
  SUPABASE_URL && SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
  !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE');

export const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

// Use this helper on pages that need the signed-in user and their public profile.
export async function getCurrentUser() {
  if (!supabase) return { user: null, profile: null, error: new Error('Supabase belum dikonfigurasi.') };
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return { user: null, profile: null, error: authError || null };

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, username, first_name, last_name, country, created_at')
    .eq('id', authData.user.id)
    .maybeSingle();

  return { user: authData.user, profile, error: profileError || null };
}

export async function signOutUser() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  window.location.assign('./auth.html');
}
