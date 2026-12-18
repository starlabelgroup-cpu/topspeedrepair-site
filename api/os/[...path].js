/* Top Speed Repair — same-origin proxy to the Service OS API.
 *
 * Why: the Service OS API CORS allowlist is per-origin and does not
 * yet include topspeedrepair.com or this project's vercel.app URL,
 * so browser calls from this site would be blocked. This proxy
 * forwards an allowlisted set of public customer endpoints
 * server-to-server. No credentials, no admin surface.
 *
 * Allowlist:
 *   POST /api/os/speedy/book
 *   POST /api/os/speedy/chat
 *   POST /api/os/speedy/extract-booking
 *   GET  /api/os/speedy/availability?date=
 *   GET  /api/os/geo/zip?zip=
 *   GET  /api/os/geo/cities
 *   GET  /api/os/bookings/track/:ref?phone=
 *   GET  /api/os/tracking/by-token/:token
 */
const API = 'https://top-speed-service-os.vercel.app/api/v1';

const ALLOW = [
  { method: 'POST', re: /^speedy\/book$/ },
  { method: 'POST', re: /^speedy\/chat$/ },
  { method: 'POST', re: /^speedy\/extract-booking$/ },
  { method: 'GET', re: /^speedy\/availability$/ },
  { method: 'GET', re: /^geo\/zip$/ },
  { method: 'GET', re: /^geo\/cities$/ },
  { method: 'GET', re: /^bookings\/track\/[A-Za-z0-9-]+$/ },
  { method: 'GET', re: /^tracking\/by-token\/[A-Za-z0-9._-]+$/ }
];

module.exports = async (req, res) => {
  const parts = (req.query.path || []).map((p) => String(p));
  const joined = parts.join('/');
  const rule = ALLOW.find((a) => a.method === req.method && a.re.test(joined));
  if (!rule) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const url = new URL(API + '/' + joined);
  for (const [k, v] of Object.entries(req.query)) {
    if (k !== 'path') url.searchParams.set(k, String(v));
  }
  try {
    const init = { method: req.method, headers: { 'Content-Type': 'application/json' } };
    if (req.method === 'POST') {
      init.body = JSON.stringify(req.body || {});
    }
    const upstream = await fetch(url.toString(), init);
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: 'Service OS is unreachable right now — please call (844) 460-7038.' });
  }
};
