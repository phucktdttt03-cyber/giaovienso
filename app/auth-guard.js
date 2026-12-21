(async function () {
  // Ẩn ngay toàn bộ nội dung để không bị lộ giao diện trong lúc kiểm tra
  document.documentElement.style.visibility = 'hidden';

  const SUPABASE_URL = 'https://ocpqkismkbsdyxqldsvy.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_ESvmOSU4gjPuYItxvYvoIw_zPrLvzKT';

  const goCheckout = () => {
    window.location.replace('/checkout.html');
  };

  try {
    if (!window.supabase) {
      goCheckout();
      return;
    }

    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data: { session }, error: sessErr } = await sb.auth.getSession();

    if (sessErr || !session || !session.user) {
      goCheckout();
      return;
    }

    const { data: profile, error: profErr } = await sb
      .from('profiles')
      .select('is_paid')
      .eq('id', session.user.id)
      .single();

    if (profErr || !profile || profile.is_paid !== true) {
      goCheckout();
      return;
    }

    // Đã đăng nhập và is_paid === true -> cho hiển thị trang
    document.documentElement.style.visibility = 'visible';
  } catch (e) {
    goCheckout();
  }
})();