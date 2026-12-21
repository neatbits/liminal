// Faste kamerastillinger (grafikkplanen, «Verktøy å bygge først»): de samme bildene før og etter en grafikkendring,
// med fast tid, fast blinking og uten filmkorn, så forskjellen er endringen og ikke tilfeldigheter.
//
//   node scripts/look-shots.mjs --label before            bygger, tar bildene til node_modules/.cache/look/before/
//   node scripts/look-shots.mjs --label film --curve film  samme stillinger med tonekurven Film
//   node scripts/look-shots.mjs --label noao --ao off      uten kontaktskyggen
//   node scripts/look-shots.mjs --label taa --aa taa --frames 24   med TAA (nok bilder til at historikken har samlet seg)
//   node scripts/look-shots.mjs --compare before film      snittforskjell per stilling + kontaktark (compare.html)
//
// --hardware tegner på skjermkortet (bildene fra SwiftShader er mørkere enn i programmet: vurder looken på ekte GPU),
// --no-build bruker dist/ som den er, --only 1,38 tar bare de stillingene, --eval "<js>" kjøres før hver stilling.
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { preview } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';

const ROOT = 'node_modules/.cache/look';
// Stillingene: et Noclip-nivå sett fra der man begynner, eventuelt snudd (yaw i grader). Velg steder med ulikt lys:
// lysrør, svakt og varmt, vann, dagslys, byen, mørke.
const VIEWS = [
  { id: 'level0', depth: 1 },
  { id: 'level0-turn', depth: 1, yaw: 150 },
  { id: 'office', depth: 3 },
  { id: 'subway', depth: 10 },
  { id: 'pool', depth: 18 },
  { id: 'city-street', depth: 22 },
  { id: 'model-city', depth: 38 },
  { id: 'concrete', depth: 42 },
  { id: 'underpass', depth: 44 },
  { id: 'cooling-tower', depth: 75 },
  { id: 'courtyard', depth: 77 },
  { id: 'sea', depth: 78 },
];

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : process.argv[i + 1];
};

async function shoot(label) {
  if (!process.argv.includes('--no-build')) execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' });
  const only = arg('--only')?.split(',').map(Number);
  const views = only ? VIEWS.filter((v) => only.includes(v.depth)) : VIEWS;
  const dir = join(ROOT, label);
  mkdirSync(dir, { recursive: true });
  const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
  const browser = await launchBrowser({ hardware: process.argv.includes('--hardware') });
  const { call, evaluate } = browser;
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  const settings = JSON.stringify({ grain: 'off', toneCurve: arg('--curve') ?? 'neutral', effects: 'full', renderScale: 1, ambientOcclusion: arg('--ao') !== 'off', antialiasing: arg('--aa') ?? 'auto' });
  try {
    await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    for (const view of views) {
      await call('Page.navigate', { url: 'about:blank' });
      await call('Page.navigate', { url: `${origin}/app/#noclip=${view.depth}` });
      await waitFor(() => evaluate(`/Test – level ${view.depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${view.depth}`);
      if (process.env.LOOK_DEBUG) console.log('open', view.id);
      await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
      await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${view.depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${view.depth}`, 120000);
      if (process.env.LOOK_DEBUG) console.log('setup', view.id);
      // Første bilde av et nytt nivå kan holde siden opptatt lenge i SwiftShader (skyggeleggerne kompileres): vent til den svarer.
      await waitFor(() => evaluate('true').catch(() => false), `idle ${view.depth}`, 300000);
      await evaluate('liminal.viewer.renderer.setAnimationLoop(null)'); // ingen bilder i bakgrunnen mens stillingen settes
      await evaluate('liminal.viewer.walk.session.resume()');
      await evaluate(`liminal.viewer.updateSettings(${settings})`);
      if (arg('--eval')) await evaluate(arg('--eval')); // til feilsøking: f.eks. en uniform skrudd helt opp
      await evaluate(`liminal.viewer.walk.walker.yaw += ${((view.yaw ?? 0) * Math.PI) / 180}`);
      // Ett bilde per kall: SwiftShader bruker opptil et par sekunder per bilde, og hvert kall har 30 s.
      const draw = `const v = liminal.viewer;
        v.walk.world.update(1, [1, 1, 1, 1]);
        v.walk.walker.applyToCamera(v.camera);
        v.lookEase.update(10); // eksponeringen helt fram
        v.postfx.render(1);`;
      if (process.env.LOOK_DEBUG) console.log('draw', view.id);
      for (let i = 0; i < Number(arg('--frames') ?? 4); i++) await evaluate(`(() => { ${draw} })()`);
      const png = await evaluate(`(() => { ${draw}
        const out = v.renderer.domElement.toDataURL('image/png').split(',')[1]; // i samme oppgave som tegningen
        v.renderer.setAnimationLoop((t) => v._tick(t));
        return out; })()`);
      writeFileSync(join(dir, `${view.id}.png`), Buffer.from(png, 'base64'));
      console.log(`shot ${label}/${view.id}`);
    }
  } finally {
    await browser.close();
    server.httpServer.close();
  }
}

// Snittforskjellen per stilling (0–255 per kanal), regnet i nettleseren, og et kontaktark side om side.
async function compare(a, b) {
  const ids = readdirSync(join(ROOT, a)).filter((f) => f.endsWith('.png') && existsSync(join(ROOT, b, f)));
  const browser = await launchBrowser();
  const rows = [];
  try {
    for (const f of ids) {
      const url = (l) => `data:image/png;base64,${readFileSync(join(ROOT, l, f)).toString('base64')}`;
      const diff = await browser.evaluate(`(async () => {
        const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
        const [x, y] = await Promise.all([load(${JSON.stringify(url(a))}), load(${JSON.stringify(url(b))})]);
        const px = (img) => { const c = document.createElement('canvas'); [c.width, c.height] = [img.width, img.height];
          const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
        const p = px(x), q = px(y); let sum = 0, max = 0;
        for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) { const d = Math.abs(p[i + k] - q[i + k]); sum += d; max = Math.max(max, d); }
        return { mean: sum / (p.length * 0.75), max };
      })()`);
      rows.push({ id: f.replace('.png', ''), ...diff });
    }
  } finally {
    await browser.close();
  }
  rows.sort((x, y) => y.mean - x.mean);
  for (const r of rows) console.log(`${r.id.padEnd(16)} mean ${r.mean.toFixed(2)}  max ${r.max}`);
  const cells = rows.map((r) => `<tr><th>${r.id}<br><small>mean ${r.mean.toFixed(2)}, max ${r.max}</small></th>
    <td><img src="${a}/${r.id}.png"></td><td><img src="${b}/${r.id}.png"></td></tr>`).join('\n');
  writeFileSync(join(ROOT, 'compare.html'), `<!doctype html><meta charset="utf-8"><title>${a} vs ${b}</title>
<style>body{background:#111;color:#ddd;font:14px sans-serif}img{width:640px}th{text-align:left;padding-right:12px}</style>
<table><tr><th></th><th>${a}</th><th>${b}</th></tr>${cells}</table>`);
  console.log(`Contact sheet: ${join(ROOT, 'compare.html')}`);
}

const pair = process.argv.indexOf('--compare');
if (pair >= 0) await compare(process.argv[pair + 1], process.argv[pair + 2]);
else await shoot(arg('--label') ?? 'shots');
