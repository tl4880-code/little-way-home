import { timingSafeEqual } from 'node:crypto';

export function createAccessPolicy({ production, publicUrl, adminPassword }) {
  const origin = publicUrl ? new URL(publicUrl).origin : '';
  if (production && !origin) throw new Error('Set PUBLIC_URL, RENDER_EXTERNAL_URL, or a Railway public domain before starting.');
  if (production && !origin.startsWith('https://')) throw new Error('Public hosting requires an HTTPS PUBLIC_URL.');
  const hosts = new Set(['localhost', '127.0.0.1', '[::1]']);
  if (origin) hosts.add(new URL(origin).hostname);
  const allowedHost = host => {
    try { return hosts.has(new URL(`http://${host}`).hostname); } catch { return false; }
  };
  function isAllowedOrigin(req) {
    const host = req.headers.host;
    if (!host || !allowedHost(host) || req.headers['sec-fetch-site'] === 'cross-site') return false;
    const requestOrigin = req.headers.origin;
    // Non-browser clients have no Origin. They get the same public, validated data.
    return !requestOrigin || requestOrigin === (production ? origin : `http://${host}`);
  }
  function requestGuard(req, res, next) {
    const healthcheck = production && req.path === '/api/health' && req.method === 'GET' && req.hostname === 'healthcheck.railway.app';
    if (!allowedHost(req.headers.host) && !healthcheck) return res.status(403).json({ error: 'Open this website from its configured address.' });
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' });
    const sockets = production ? `wss://${new URL(origin).host}` : `ws://${req.headers.host}`;
    res.set('Content-Security-Policy', `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ${sockets}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`);
    if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !isAllowedOrigin(req)) return res.status(403).json({ error: 'Please submit from this website.' });
    next();
  }
  function ownerGuard(req, res, next) {
    const route = req.path.toLowerCase().replace(/\/+$/, '');
    const ownerPath = route === '/studio' || route === '/studio.html' || route === '/international-studio.html' || route.startsWith('/api/admin');
    if (!production || !ownerPath) return next();
    res.set('Cache-Control', 'no-store');
    if (adminPassword.length < 20) return res.status(503).json({ error: 'The owner studio is not configured yet.' });
    const received = req.headers.authorization || '';
    const expected = `Basic ${Buffer.from(`owner:${adminPassword}`).toString('base64')}`;
    const a = Buffer.from(received), b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      res.set('WWW-Authenticate', 'Basic realm="Little Way Home owner", charset="UTF-8"');
      return res.status(401).json({ error: 'Owner sign-in required.' });
    }
    next();
  }
  return { requestGuard, ownerGuard, isAllowedOrigin };
}
