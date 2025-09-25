import { supabase } from '@/lib/supabase';

const toEmail = (id: string) => id.includes('@') ? id.trim() : `${id.trim()}@rezz.local`;

export async function loginWithUsernamePassword(usernameOrEmail: string, password: string) {
  const email = toEmail(usernameOrEmail);

  // 1) Try sign-in
  let { data, error } = await supabase.auth.signInWithPassword({ email, password });

  // 2) If not found, sign-up then sign-in (dev-friendly)
  if (error && /invalid login/i.test(error.message)) {
    const { error: signUpErr } = await supabase.auth.signUp({ email, password });
    if (signUpErr && !/registered/i.test(signUpErr.message)) throw signUpErr;

    ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));
    if (error) throw error;

    // 3) Store username in profile after first login
    await supabase.rpc('ensure_profile', { _username: usernameOrEmail.trim() });
  } else if (error) {
    throw error;
  } else {
    // make sure profile exists (no-op if it does)
    await supabase.rpc('ensure_profile', { _username: usernameOrEmail.trim() });
  }

  return data.user;
}