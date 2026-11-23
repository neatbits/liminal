// Nettstedet slik det skal ligge på serveren (liminalsimulator.com, neatbits.no/liminal/), i dist-web/: vedlikeholdssiden og
// .htaccess fra web/, forhåndsbildet og tilbakemeldings-API-et (api/, som programmet sender til: desktop/files.mjs). Simulatoren er
// ikke med – den er bare i programmet (dist/). Last opp innholdet i dist-web/, aldri dist/.
//
//   npm run build:web
import { cpSync, rmSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEB_OUT = 'dist-web';

/** Setter sammen dist-web/ på nytt. Returnerer filene (relative stier med skråstrek). */
export function buildWeb(out = WEB_OUT) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync('web', out, { recursive: true });
  cpSync(join('public', 'og-image.jpg'), join(out, 'og-image.jpg'));
  cpSync(join('public', 'api'), join(out, 'api'), { recursive: true });
  const files = [];
  const walk = (dir, prefix = '') => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(dir, e.name), `${prefix}${e.name}/`);
      else files.push(prefix + e.name);
    }
  };
  walk(out);
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = buildWeb();
  console.log(`${WEB_OUT}/ (${files.length} filer) – last opp innholdet til nettstedet:`);
  for (const f of files) console.log('  ' + f);
  console.log('Slett også app/, about/ og assets/ på serveren (simulatoren). api/ skal bli liggende.');
}
