// One-off: fetch the latest Weather-FX release assets and verify the manifest hashes.
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const OUT = process.argv[2] ?? '.';
fs.mkdirSync(OUT, { recursive: true });

function get(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 10) return reject(new Error('redirects'));
    https.get(url, { headers: { 'User-Agent': 'sharttv-weatherfx-sync' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(get(new URL(res.headers.location, url).toString(), dest, redirects + 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode} ${url}`)); }
      const out = fs.createWriteStream(dest);
      res.pipe(out);
      out.on('finish', () => resolve(dest));
      out.on('error', reject);
    }).on('error', reject);
  });
}

const BASE = 'https://github.com/sworrl/weather-fx/releases/latest/download/';
const manifestPath = path.join(OUT, 'manifest.json');
await get(BASE + 'manifest.json', manifestPath);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
console.log('version', manifest.version, 'commit', manifest.commitSha, 'built', manifest.builtAt);

const files = [
  ['weather-fx-runtime.js', manifest.sha256.js],
  ['weather-fx-runtime.css', manifest.sha256.css],
  ['weather-fx-holidays.tar.gz', manifest.sha256.holidays],
];
for (const [name, expected] of files) {
  const dest = path.join(OUT, name);
  await get(BASE + name, dest);
  const actual = crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex');
  if (expected && actual !== expected) throw new Error(`hash mismatch for ${name}: ${actual} != ${expected}`);
  console.log('ok', name, fs.statSync(dest).size, 'sha256', actual);
}
