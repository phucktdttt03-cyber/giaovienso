import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://ocpqkismkbsdyxqldsvy.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ESvmOSU4gjPuYItxvYvoIw_zPrLvzKT';

const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const { data: { session } } = await sb.auth.getSession();

if (!session?.user) {
  location.replace('/checkout.html');
} else {
  const { data } = await sb.from('profiles').select('is_paid').eq('id', session.user.id).single();
  if (!data?.is_paid) location.replace('/checkout.html');
}