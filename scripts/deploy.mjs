// Publisering: nettstedet er stengt, og simulatoren er bare i programmet (desktop/). Laster opp vedlikeholdssiden i web/ (index.html og
// .htaccess, som sender alle andre adresser dit), forhåndsbildet og tilbakemeldings-API-et (api/, som programmet sender til) over SFTP.
// dist/ (programmet) lastes ikke opp.
//
//   npm run deploy                      – bruker .env.deploy
//   npm run deploy -- --env .env.deploy.neatbits
//   npm run deploy -- --dry-run         – viser hva som ville blitt lastet opp (og slettet med --purge)
//   npm run deploy -- --purge           – sletter også simulatoren på serveren (app/, about/, assets/; api/ blir)
//
// Tilkoblingen står i .env.deploy (se deploy.example.env) og havner aldri i git.
import { readFileSync, existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { createInterface } from 'node:readline/promises';
import SftpClient from 'ssh2-sftp-client';
import { buildWeb, WEB_OUT } from './build-web.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

function readEnv(file) {
  if (!existsSync(file)) {
    console.error(`Fant ikke ${file}. Kopier deploy.example.env til ${file} og fyll inn tilkoblingen.`);
    process.exit(1);
  }
  const env = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trim().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return env;
}

const envFile = option('--env', '.env.deploy');
const env = readEnv(envFile);
const remoteRoot = env.DEPLOY_DIR || '/';
const dry = flag('--dry-run');

// Det som lastes opp: nettstedet slik scripts/build-web.mjs setter det sammen i dist-web/. .htaccess først, siden til slutt.
const files = buildWeb().sort((a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')));
const source = Object.fromEntries(files.map((f) => [f, join(WEB_OUT, f)]));
/** Simulatoren slik bygget la den ut (dist/): det --purge sletter på serveren (api/ blir: programmets tilbakemeldinger). */
const OLD = ['app', 'about', 'assets'];
console.log(`\n${files.length} filer → ${env.DEPLOY_USER}@${env.DEPLOY_HOST}:${remoteRoot}${dry ? ' (prøvekjøring)' : ''}`);
if (dry) {
  for (const f of files) console.log('  ' + f);
  if (flag('--purge')) for (const d of OLD) console.log('  ✕ ' + d + '/');
  process.exit(0);
}

let password = env.DEPLOY_PASSWORD;
if (!password && !env.DEPLOY_KEY) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question('Passord for SFTP: ');
  rl.close();
}

const sftp = new SftpClient();
try {
  await sftp.connect({
    host: env.DEPLOY_HOST,
    port: Number(env.DEPLOY_PORT || 22),
    username: env.DEPLOY_USER,
    ...(env.DEPLOY_KEY ? { privateKey: readFileSync(env.DEPLOY_KEY) } : { password }),
  });
  const made = new Set();
  for (const f of files) {
    const remote = posix.join(remoteRoot, f);
    const dir = posix.dirname(remote);
    if (!made.has(dir)) {
      await sftp.mkdir(dir, true).catch(() => {}); // finnes den, er det greit
      made.add(dir);
    }
    await sftp.fastPut(source[f], remote);
    console.log('  ↑ ' + f);
  }
  if (flag('--purge')) {
    // Simulatoren på serveren: mappene bygget la ut. .htaccess sender dem til vedlikeholdssiden uansett, men de skal ikke ligge der.
    for (const d of OLD) {
      const remote = posix.join(remoteRoot, d);
      if (!(await sftp.exists(remote))) continue;
      await sftp.rmdir(remote, true);
      console.log('  ✕ ' + d + '/');
    }
  }
  console.log('\nPublisert.');
} catch (e) {
  console.error(`\nPublisering feilet: ${e.message}`);
  process.exitCode = 1;
} finally {
  await sftp.end().catch(() => {});
}
