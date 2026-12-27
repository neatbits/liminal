// Samlet helsesjekk for kodebasen (npm run verify / verify:fast):
// 1. Filstørrelse-disiplin (<= 300 linjer, 400-unntak kun for src/core/lang/*.js)
// 2. Renhetskontroll i src/core og src/gen (ingen three.js, window, document eller localStorage-lekkasjer)
// 3. Ingen tomme catch {} som svelger feil i stillhet
// 4. Relativ import-oppløsning i src/ og desktop/ (fanger ødelagte/manglende filer)
// 5. Vitest + produksjonsbygg (med --fast hoppes Vitest over)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const fast = process.argv.includes('--fast');
const LANG_EXCEPT = /^src[\\/]core[\\/]lang[\\/][^\\/]+\.js$/;
const PURITY_SKIP = /^src[\\/]core[\\/]store-backend\.js$/;
const errors = [];

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.includes(path.extname(e.name))) out.push(p);
  }
  return out;
}

const srcFiles = walk(path.join(ROOT, 'src'), ['.js', '.css']);
const testFiles = walk(path.join(ROOT, 'test'), ['.js']);
const desktopFiles = walk(path.join(ROOT, 'desktop'), ['.mjs', '.js', '.cjs']);

// 1. Linjegrense (300, unntak 400 for språkfiler).
for (const file of [...srcFiles, ...testFiles, ...desktopFiles]) {
  const rel = path.relative(ROOT, file);
  const limit = LANG_EXCEPT.test(rel) ? 400 : 300;
  const raw = fs.readFileSync(file, 'utf8');
  const lines = raw ? raw.replace(/\r?\n$/, '').split(/\r?\n/).length : 0;
  if (lines > limit) errors.push(`Linjegrense (${lines} > ${limit}): ${rel}`);
}

// 2. Ren logikk i src/core og src/gen (stripp linjekommentarer før mønstersjekk).
const pureFiles = [...walk(path.join(ROOT, 'src/core'), ['.js']), ...walk(path.join(ROOT, 'src/gen'), ['.js'])];
const impureRe = /from\s+['"]three['"]|\b(?:window|document|localStorage)\./;
for (const file of pureFiles) {
  const rel = path.relative(ROOT, file);
  if (PURITY_SKIP.test(rel)) continue;
  const code = fs.readFileSync(file, 'utf8').replace(/\/\/.*$/gm, '');
  if (impureRe.test(code)) errors.push(`Renhetsbrudd (DOM/three.js i ren logikk): ${rel}`);
}

// 3. Tomme catch {} + 4. Relativ import-oppløsning.
const importRe = /(?:import|export)\s+(?:[^'"]+\s+from\s+)?['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g;
const emptyCatchRe = /catch\s*(?:\([^)]*\))?\s*\{\s*\}/;
for (const file of [...srcFiles.filter((f) => f.endsWith('.js')), ...desktopFiles]) {
  const rel = path.relative(ROOT, file);
  const text = fs.readFileSync(file, 'utf8');
  if (emptyCatchRe.test(text)) errors.push(`Tom catch-blokk uten kommentar/håndtering: ${rel}`);
  for (const m of text.matchAll(importRe)) {
    const spec = m[1] || m[2];
    const clean = spec.split('?')[0];
    const target = path.resolve(path.dirname(file), clean);
    if (!fs.existsSync(target) && !fs.existsSync(`${target}.js`) && !fs.existsSync(path.join(target, 'index.js'))) {
      errors.push(`Ødelagt import "${spec}" i ${rel}`);
    }
  }
}

if (errors.length) {
  console.error(`VERIFY FAIL (${errors.length} funn):`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log(`Statisk helsesjekk OK (${srcFiles.length} src, ${testFiles.length} test, ${desktopFiles.length} desktop).`);

const run = (args) => execFileSync(process.execPath, args, { stdio: 'inherit', cwd: ROOT });
if (!fast) run(['./node_modules/vitest/vitest.mjs', 'run']);
run(['./node_modules/vite/bin/vite.js', 'build']);
console.log('VERIFY PASS');
