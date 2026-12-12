module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('method');

  let data = req.body;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (e) { return res.status(400).send('bad json'); }
  }
  data = data || {};

  data.client_ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();

  try {
    const r = await fetch(process.env.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data),
      redirect: 'follow'
    });
    const t = (await r.text()).trim();
    return res.status(['ok', 'ignored'].includes(t) ? 200 : 502).send(t.slice(0, 100));
  } catch (e) {
    return res.status(502).send('upstream');
  }
};
