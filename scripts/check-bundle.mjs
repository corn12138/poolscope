import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../web/dist');
const manifest = JSON.parse(readFileSync(resolve(root, '.vite/manifest.json'), 'utf8'));
const initial = new Set();
function visit(key) {
  if (initial.has(key)) return;
  initial.add(key);
  for (const dependency of manifest[key].imports ?? []) visit(dependency);
}
for (const [key, chunk] of Object.entries(manifest)) if (chunk.isEntry) visit(key);
const chunks = [...initial].map(key => {
  const { file } = manifest[key];
  const bytes = readFileSync(resolve(root, file));
  return { file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length };
});
const gzipBytes = chunks.reduce((sum, chunk) => sum + chunk.gzipBytes, 0);
// The stage-09 baseline is 116,340 bytes. This budget preserves at least a
// 20% reduction and counts all static dependencies, not just the entry file.
const budgetBytes = 90 * 1024;
console.log(JSON.stringify({ chunks, gzipBytes, budgetBytes, passed: gzipBytes <= budgetBytes }, null, 2));
if (gzipBytes > budgetBytes) process.exitCode = 1;
