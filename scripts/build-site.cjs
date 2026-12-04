const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const name of ['index.html', 'shop.html', 'styles.css', 'script.js', 'site-config.js', 'hub-client.mjs']) fs.copyFileSync(path.join(root, name), path.join(out, name));
for (const name of ['assets', 'data', 'hub']) {
  const target = path.join(out, name);
  fs.mkdirSync(target, { recursive: true });
  for (const file of fs.readdirSync(path.join(root, name))) {
    if (file.endsWith('.pdf')) continue;
    fs.copyFileSync(path.join(root, name, file), path.join(target, file));
  }
}
console.log(`Built public assets in ${out}`);
