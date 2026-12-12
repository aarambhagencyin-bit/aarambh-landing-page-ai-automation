// Returns anonymised, real recent call requests for the website pop-up.
// Cached at Vercel's edge for 5 minutes so the Google Sheet is not hit on every page view.
module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).send('method');
  try {
    const r = await fetch(process.env.APPS_SCRIPT_URL + '?action=recent', { redirect: 'follow' });
    const data = await r.json();
    const items = (Array.isArray(data.items) ? data.items : []).slice(0, 15).map(i => ({
      type: String(i.type || '').slice(0, 60),
      city: String(i.city || '').slice(0, 30),
      ts: Number(i.ts) || 0
    }));
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ items });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ items: [] });
  }
};
