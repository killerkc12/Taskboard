// Fails the build if an inline <script> in the built pages isn't allowed by the
// Content-Security-Policy in vercel.json. Editing an inline script changes its hash;
// without this check the live site would silently block it. Usage: node scripts/check-csp.mjs <outDir>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2] || 'dist';
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const csp = vercel.headers.flatMap(h => h.headers).find(h => h.key.toLowerCase() === 'content-security-policy')?.value || '';
const scriptSrc = (csp.split(';').map(d => d.trim()).find(d => d.startsWith('script-src ')) || '').split(/\s+/);
if (!scriptSrc.length || !scriptSrc.includes("'self'")) { console.error('check-csp: no script-src in vercel.json'); process.exit(1); }

const htmlFiles = (dir) => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith('.html') ? [p] : []; });
const missing = new Map();
for (const file of htmlFiles(outDir)) {
  for (const m of readFileSync(file, 'utf8').matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type=["']application\/(ld\+)?json["']/.test(m[1])) continue;   // data, not run
    const hash = `'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`;
    if (!scriptSrc.includes(hash)) missing.set(hash, `${file}: ${m[2].trim().slice(0, 60)}`);
  }
}
if (missing.size) {
  console.error('check-csp: these inline scripts are not in vercel.json script-src (add the hash, or the live site will block them):');
  for (const [h, where] of missing) console.error(`  ${h}  ← ${where}`);
  process.exit(1);
}
console.log('check-csp: every inline script is allowed by the CSP');
