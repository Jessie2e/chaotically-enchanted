// Toolkit Vercel adapter. Keep the shared validation and secret handling in server/proxy.cjs.
const { handleHub } = require('../server/proxy.cjs');

module.exports = async function (req, res) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 20000) {
      res.statusCode = 413;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.end('{"ok":false,"error":"Request too large."}');
      return;
    }
    chunks.push(chunk);
  }
  const origin = 'https://' + req.headers.host;
  const response = await handleHub(new Request(origin + req.url, {
    method: req.method,
    headers: req.headers,
    ...(!['GET', 'HEAD'].includes(req.method) ? { body: Buffer.concat(chunks) } : {})
  }), process.env);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(await response.text());
};
module.exports.config = { api: { bodyParser: false } };
