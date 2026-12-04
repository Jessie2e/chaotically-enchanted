// Local-only synthetic hub preview. No Google account, mail, or persistent records.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'dist');
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const send = (res, status, body, type = 'application/json') => { res.writeHead(status, { 'content-type': type }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/api/hub') {
    if (req.method === 'GET') {
      if (url.searchParams.get('action') === 'events') return send(res, 200, { ok: true, events: [{ id: 'preview-event', date: '2027-03-20', time: '11:00', title: 'Preview market', venue: 'Sample venue', description: 'Synthetic preview event.' }] });
      if (url.searchParams.get('action') === 'testimonials') return send(res, 200, { ok: true, testimonials: [{ id: 'preview-feedback', name: 'Sample Customer', text: 'Synthetic preview feedback.', rating: 5 }] });
      return send(res, 404, { ok: false });
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', part => { body += part; });
      return req.on('end', () => {
        try { const payload = JSON.parse(body); return send(res, 200, { ok: true, message: payload.action === 'testimonial' ? 'Thank you. Your testimonial is awaiting review.' : 'Your request is saved. This is not an order.' }); }
        catch { return send(res, 400, { ok: false, error: 'Invalid request' }); }
      });
    }
    return send(res, 405, { ok: false });
  }
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.resolve(root, '.' + decodeURIComponent(pathname));
  if (!file.startsWith(root + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(file, (error, data) => error ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, data, mime[path.extname(file)] || 'application/octet-stream'));
}).listen(8765, '127.0.0.1', () => console.log('Synthetic preview: http://127.0.0.1:8765'));
