(async function () {
  document.documentElement.style.visibility = 'hidden';

  const SUPABASE_URL = 'https://ocpqkismkbsdyxqldsvy.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_ESvmOSU4gjPuYItxvYvoIw_zPrLvzKT';

  try {
    if (!window.supabase) {
      window.location.replace('/checkout.html');
      return;
    }

    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data: { session }, error } = await sb.auth.getSession();

    if (error || !session || !session.user) {
      window.location.replace('/checkout.html');
      return;
    }

    // Lưu trạng thái đăng nhập & quyền VIP cho trang game kiểm tra
    window.__VUIHOC_USER__ = session.user;
    window.__VUIHOC_IS_PAID__ = false;

    const { data: profile } = await sb
      .from('profiles')
      .select('is_paid')
      .eq('id', session.user.id)
      .single();

    window.__VUIHOC_IS_PAID__ = Boolean(profile && profile.is_paid === true);
    document.documentElement.style.visibility = 'visible';
  } catch (e) {
    window.location.replace('/checkout.html');
  }
})();