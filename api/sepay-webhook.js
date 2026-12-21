module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const expectedKey = (process.env.SEPAY_API_KEY || '').trim();
  const authHeader = String(req.headers.authorization || req.headers['x-api-key'] || '');
  const token = authHeader.replace(/^(Apikey|Bearer)\s+/i, '').trim();

  if (expectedKey && token !== expectedKey) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ ok: false, error: 'Missing Supabase env vars' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      body = body ? JSON.parse(body) : {};
    } else if (!body || typeof body !== 'object') {
      body = {};
    }

    const content = String(body.content || body.description || '').toUpperCase();
    const amount = Number(body.transferAmount ?? body.amount ?? 0);
    const transferType = String(body.transferType || 'in').toLowerCase();

    if (transferType !== 'in' || amount < 60000) {
      return res.status(200).json({ ok: true, skipped: 'Amount or type not matched' });
    }

    const match = content.match(/\bG45[A-Z0-9]+\b/);
    if (!match) {
      return res.status(200).json({ ok: true, skipped: 'No payment_code found' });
    }

    const paymentCode = match[0];
    const endpoint = `${supabaseUrl}/rest/v1/profiles?payment_code=eq.${encodeURIComponent(paymentCode)}`;

    const supaRes = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        is_paid: true,
        paid_at: new Date().toISOString(),
      }),
    });

    const rawText = await supaRes.text();
    let parsed = null;
    try { parsed = JSON.parse(rawText); } catch { parsed = rawText; }

    if (!supaRes.ok) {
      console.error('Supabase REST error:', supaRes.status, parsed);
      return res.status(500).json({ ok: false, error: 'Supabase REST error', status: supaRes.status });
    }

    return res.status(200).json({ ok: true, updated: parsed });
  } catch (err) {
    console.error('Webhook crash:', err);
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Server error' });
  }
};