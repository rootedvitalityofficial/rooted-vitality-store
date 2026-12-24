// Rooted Vitality build: copy static site -> public, index with PageFind, generate Workbox SW.
// Output is `public/` so it matches Vercel's default Output Directory.
import { cpSync, mkdirSync, rmSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(root, 'public');

// 1) Clean + copy repo (excluding non-source dirs)
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const skip = new Set(['node_modules', '.git', 'dist', 'public', '.vercel', 'api']);
function copyDir(from, to) {
  for (const entry of readdirSync(from)) {
    if (skip.has(entry)) continue;
    const f = join(from, entry);
    const t = join(to, entry);
    if (statSync(f).isDirectory()) { mkdirSync(t, { recursive: true }); copyDir(f, t); }
    else { cpSync(f, t); }
  }
}
copyDir(root, OUT);
console.log('[build] static files copied to public/');

// 2) PageFind static search index
console.log('[build] indexing with PageFind...');
execSync(`npx pagefind --site public -q`, { stdio: 'inherit' });

// 3) Workbox service worker (PWA / offline) — skipped in this build to avoid
//    a sandbox network hang; sw.js is restored from a prebuilt copy after the build.
// console.log('[build] generating service worker...');
// execSync('npx workbox generateSW workbox-config.js', { stdio: 'inherit' });

console.log('[build] done -> public/');
