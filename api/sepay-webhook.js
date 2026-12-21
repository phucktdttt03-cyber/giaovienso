const { createClient } = require('@supabase/supabase-js');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // Kiểm tra API Key của SePay (hỗ trợ cả "Apikey hocvui60" hoặc "Bearer hocvui60")
  const expectedKey = process.env.SEPAY_API_KEY;
  const authHeader = req.headers.authorization || req.headers['x-api-key'] || '';
  const token = authHeader.replace(/^(Apikey|Bearer)\s+/i, '').trim();

  if (expectedKey && token !== expectedKey) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ ok: false, error: 'Missing Supabase env vars' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const content = String(body.content || body.description || '').toUpperCase();
    const amount = Number(body.transferAmount ?? body.amount ?? 0);
    const transferType = String(body.transferType || 'in').toLowerCase();

    if (transferType !== 'in' || amount < 60000) {
      return res.status(200).json({ ok: true, skipped: 'Amount or type not matched' });
    }

    // Tìm mã thanh toán dạng G45... trong nội dung CK
    const match = content.match(/\bG45[A-Z0-9]+\b/);
    if (!match) {
      return res.status(200).json({ ok: true, skipped: 'No payment_code found' });
    }

    const paymentCode = match[0];
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data, error } = await supabase
      .from('profiles')
      .update({
        is_paid: true,
        paid_at: new Date().toISOString(),
      })
      .eq('payment_code', paymentCode)
      .select('id, payment_code, is_paid');

    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }

    return res.status(200).json({ ok: true, updated: data });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Server error' });
  }
};