// Gjør kildemodellene i 3dmodels/<navn>/ (glTF fra Poly Haven, Sketchfab …) om til én komprimert
// models/<navn>.glb hver: teksturer som WebP i god kvalitet (TEXTURE) på maks 1024 px, meshopt-komprimert geometri og
// ubrukte data fjernet. Spillet er et program (Electron) som laster filene lokalt: det er ikke filstørrelsen som teller, men hvordan
// det ser ut og videominnet (som følger pikslene, ikke filen). Kjør med `npm run models` etter å ha lagt til eller endret en modell.
//
// Forbehandling før komprimeringen:
// - Materialer i det gamle spec/gloss-formatet gjøres om til metal/rough (three.js leser ikke
//   spec/gloss lenger – teksturene ville forsvunnet).
// - Modeller med «bakt» lys i emissive-teksturen og ingen fargetekstur (vanlig fra Blender,
//   ofte med unlit-materialer) får emissive-teksturen som fargetekstur – three.js viser ellers
//   ikke teksturen på unlit-materialer.
// - Valgfri 3dmodels/<navn>/model.json: { "drop": ["Plane_BakedTable", …] } fjerner deler av
//   modellen (noder med navn som begynner slik), f.eks. et bord eller et gulv modellen kom med,
//   og "textureSize" setter største tekstur: 1024 er standard, 2048 for store ting man ser nært (fyret), 512 for små (en kopp) –
//   aldri mindre bare for å få en mindre fil. "simplify": 0.15 forenkler
//   geometrien til ca. 15 % av trekantene (tunge modeller; "simplifyError" = tillatt feil).
//   "join": true slår sammen delene først – modeller som er kuttet i biter på 65k hjørner kan
//   ellers ikke forenkles, fordi kantene mellom bitene er låst.
//   "split": { "<navn>": "<nodeprefiks>", … } deler en fil med flere modeller i hver sin
//   models/<navn>.glb (bare noden som starter med prefikset, og det under den, beholdes). Et objekt i stedet
//   for prefikset gir egne valg for den modellen ({ "clip": …, "nodes": … }): flere ting klippet ut av én scene.
// Bare modeller som er nyere enn sin .glb (eller mangler den) bygges; --all bygger alle.
import { readdirSync, mkdirSync, statSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { metalRough, prune, weld, simplify, flatten, join as joinParts, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
import { retailArt } from './retail-art.mjs';
import { departuresArt } from './departures-art.mjs';
import { lanternArt } from './lantern-art.mjs';

export const TEXTURE = { SIZE: 1024, QUALITY: 90 }; // standard største tekstur (px) og WebP-kvalitet (CLI-ens standard er 80)
import { electronicsArt } from './electronics-art.mjs';
import { vhsArt } from './vhs-art.mjs';
import { sampleMorphClip } from './model-morphs.mjs';
import { bakePose } from './model-pose.mjs';
import { vertexColorsToMaterials } from './model-colors.mjs';
import { unfight, dropSole } from './model-unfight.mjs';
import { rotateModel } from './model-rotate.mjs';
import { clipModel, squashModel, reshadeBefore, reshadeAfter } from './model-trim.mjs';
import { grayTextures } from './model-gray.mjs';
import { tinArt } from './tin-art.mjs';
import { splitSlideDoors } from './model-doors.mjs';

const SRC = '3dmodels';
const OUT = 'models';
const all = process.argv.includes('--all');
// Valgfrie mappenavn begrenser byggingen: npm run models -- arm_chair coffee_mug.
const selected = new Set(process.argv.slice(2).filter((arg) => !arg.startsWith('--')));
mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

/** Sprer nabofargen ut i helt gjennomsiktige piksler (alpha = 0), så utskårne blader/nåler ikke får mørk rand ved filtrering. */
async function bleedAlpha(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const out = Uint8Array.from(data);
  let filled = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (out[i * 4 + 3] > 0) filled[i] = 1;
  for (let pass = 0; pass < 8; pass++) {
    const next = Uint8Array.from(filled);
    let any = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (filled[i]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!filled[j]) continue;
        r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2]; n++;
      }
      if (!n) continue;
      out[i * 4] = Math.round(r / n); out[i * 4 + 1] = Math.round(g / n); out[i * 4 + 2] = Math.round(b / n);
      next[i] = 1; any = true;
    }
    filled = next;
    if (!any) break;
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

/** Nyeste endringstid i mappen (modellfil, bin, teksturer, model.json). */
function newest(dir) {
  let t = 0;
  for (const f of readdirSync(dir, { recursive: true })) t = Math.max(t, statSync(join(dir, String(f))).mtimeMs);
  return t;
}

for (const name of readdirSync(SRC)) {
  if (selected.size && !selected.has(name)) continue;
  const dir = join(SRC, name);
  if (!statSync(dir).isDirectory()) continue;
  const file = readdirSync(dir).find((f) => ['.gltf', '.glb'].includes(extname(f).toLowerCase()));
  if (!file) {
    console.warn(`${name}: ingen .gltf/.glb – hoppet over`);
    continue;
  }
  const configFile = join(dir, 'model.json');
  const config = existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')) : {};
  if (config.disabled) {
    console.log(`${name}: hoppet over (${config.disabled})`);
    continue;
  }
  for (const [target, keep] of config.split ? Object.entries(config.split) : [[name, null]]) {
    // Et objekt i split gir egne valg for den modellen (f.eks. clip ut én ting av en scene); `nodes` er prefiksene.
    const own = keep && typeof keep === 'object' && !Array.isArray(keep);
    await build(dir, file, own ? { ...config, ...keep } : config, target, own ? (keep.nodes ?? null) : keep);
  }
}

async function build(dir, file, config, name, keep) {
  const out = join(OUT, `${name}.glb`);
  const artFile = { retail: 'scripts/retail-art.mjs', electronics: 'scripts/electronics-art.mjs', vhs: 'scripts/vhs-art.mjs', tin: 'scripts/tin-art.mjs', departures: 'scripts/departures-art.mjs', lantern: 'scripts/lantern-art.mjs' }[config.art];
  const helper = (on, file) => (on ? statSync(file).mtimeMs : 0);
  const changed = Math.max(newest(dir), artFile ? statSync(artFile).mtimeMs : 0,
    helper(config.clip || config.reshade || config.squash, 'scripts/model-trim.mjs'), helper(config.gray, 'scripts/model-gray.mjs'), helper(config.rotate, 'scripts/model-rotate.mjs'),
    config.morphSamples ? statSync('scripts/model-morphs.mjs').mtimeMs : 0, config.pose !== undefined ? statSync('scripts/model-pose.mjs').mtimeMs : 0,
    config.unfight || config.sole ? statSync('scripts/model-unfight.mjs').mtimeMs : 0,
    config.slideDoors ? statSync('scripts/model-doors.mjs').mtimeMs : 0);
  if (!all && existsSync(out) && statSync(out).mtimeMs > changed && !(config.vertexColors && statSync('scripts/model-colors.mjs').mtimeMs > statSync(out).mtimeMs)) return;

  const doc = await io.read(join(dir, file));
  if (config.clip) console.log(`${name}: ${clipModel(doc, config.clip)} trekanter utenfor clip fjernet`); // scripts/model-trim.mjs
  if (config.squash) squashModel(doc, config.squash); // trykker sammen en del av modellen (scripts/model-trim.mjs)
  if (config.rotate) rotateModel(doc, config.rotate); // kilden ligger feil vei (scripts/model-rotate.mjs)
  if(config.morphSamples)sampleMorphClip(doc,config.morphSamples);
  if (config.pose !== undefined) bakePose(doc, config.pose); // én stilling fra skjelettanimasjonen (scripts/model-pose.mjs)
  if (config.art === 'retail') await retailArt(doc, name);
  if (config.art === 'electronics') await electronicsArt(doc, name);
  if (config.art === 'vhs') await vhsArt(doc);
  if (config.art === 'tin') await tinArt(doc); // egen etikett (scripts/tin-art.mjs)
  if (config.art === 'departures') await departuresArt(doc); // avgangene på tavla (scripts/departures-art.mjs)
  if (config.art === 'lantern') await lanternArt(doc); // egen etikett på gassboksen (scripts/lantern-art.mjs)
  if (keep) {
    // Bare den ene modellen: søsknene til noden med prefikset fjernes.
    const prefixes = Array.isArray(keep) ? keep : [keep];
    // «Object_3$» er nøyaktig det navnet (ellers ville også Object_30 … passet), resten er prefikser.
    const matches = n => prefixes.some(p => (p.endsWith('$') ? n.getName() === p.slice(0, -1) : n.getName().startsWith(p)));
    const node = doc.getRoot().listNodes().find(matches);
    if (!node) throw new Error(`${name}: fant ingen node som starter med «${keep}»`);
    for (const sib of node.getParentNode()?.listChildren() ?? []) if (!matches(sib)) sib.dispose();
  }
  for (const prefix of config.drop ?? []) {
    for (const node of doc.getRoot().listNodes()) if (node.getName().startsWith(prefix)) node.dispose();
  }
  // dropMeshes: noder med en mesh der navnet inneholder en av tekstene fjernes (de grovere utgavene av en figur med flere
  // detaljnivåer, male_rigged: «Body001_…», «Hair002_…»), når nodene selv bare heter Object_n.
  for (const part of config.dropMeshes ?? []) {
    for (const node of doc.getRoot().listNodes()) if (node.getMesh()?.getName().includes(part)) node.dispose();
  }
  // dropMaterials: deler med disse materialene fjernes (glass som ikke er en egen node: klokkeglasset dekket viserne, siden
  // gjenstandene tegnes uten gjennomsiktighet).
  for (const name of config.dropMaterials ?? []) {
    for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) if (p.getMaterial()?.getName() === name) p.dispose();
  }
  for (const m of doc.getRoot().listMaterials()) {
    if (m.getBaseColorTexture() || !m.getEmissiveTexture()) continue;
    m.setBaseColorTexture(m.getEmissiveTexture());
    m.setBaseColorFactor([1, 1, 1, 1]);
    m.setEmissiveTexture(null);
    m.setEmissiveFactor([0, 0, 0]);
  }
  // glow: materialer som bare lyser (emissiv farge, svart grunnfarge – sifrene på resultattavla) får lysfargen som grunnfarge;
  // spillet tegner ikke emissive farger, så de ble svarte.
  for (const m of doc.getRoot().listMaterials()) {
    if (!(config.glow ?? []).includes(m.getName()) || m.getBaseColorTexture()) continue;
    m.setBaseColorFactor([...m.getEmissiveFactor(), 1]).setEmissiveFactor([0, 0, 0]);
  }
  // color: én matt farge i stedet for teksturen – for skannede kunstverk, der teksturen er kunstnerens maling (CLAUDE.md: andres
  // kunst males om). Gjelder den høye i Noclip (long_man_standing, en skannet skulptur): svart, uten ansikt, som i brevene.
  if (config.color) {
    const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const rgb = [1, 3, 5].map((k) => linear(parseInt(config.color.slice(k, k + 2), 16) / 255));
    for (const m of doc.getRoot().listMaterials()) {
      m.setBaseColorTexture(null).setBaseColorFactor([...rgb, 1]).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(1);
    }
  }
  // plain: [materialnavn] mister fargeteksturen (og får fargen i colors) – reklamebåndet i T-banevogna var et foto av ekte
  // plakater (andres kunst, varemerker og ansikter: CLAUDE.md), så det blir en tom, lys flate.
  for (const m of doc.getRoot().listMaterials()) if ((config.plain ?? []).includes(m.getName())) m.setBaseColorTexture(null).setBaseColorFactor([1, 1, 1, 1]);
  // colors: { materialnavn: "#rrggbb" } gir materialer uten tekstur en annen grunnfarge – vedovnen var nesten svart (0,03
  // lineært) i kilden, og med bakt lys ble den en svart silhuett uten dør og detaljer.
  for (const m of doc.getRoot().listMaterials()) {
    const hex = config.colors?.[m.getName()];
    if (!hex || m.getBaseColorTexture()) continue;
    const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    m.setBaseColorFactor([...[1, 3, 5].map((k) => linear(parseInt(hex.slice(k, k + 2), 16) / 255)), 1]);
  }
  // unfight: lag som ligger rett oppå hverandre (finer på skroget) flimrer – det tynneste skyves litt ut (scripts/model-unfight.mjs).
  if (config.gray) await grayTextures(doc, config.gray); // farges av temaet i spillet (scripts/model-gray.mjs)
  if (config.unfight) console.log(`${name}: ${unfight(doc, config.unfight)} flater skjøvet ut (z-fighting)`);
  // sole: bunnen av bena ligger i gulvplanet og flimrer mot det (tosidig materiale) – fjernes.
  if (config.sole) console.log(`${name}: ${dropSole(doc)} trekanter i gulvplanet fjernet`);
  await doc.transform(metalRough(), prune());
  // matte: modeller med bare fargede materialer. Ulike metall-/ruhetsverdier gir paletten en egen tekstur, og den røde
  // kanalen der leses som skygge (world/objects.js: arm) – vasken ble mørk. Lyset bakes, så verdiene brukes ikke uansett.
  if (config.matte) for (const m of doc.getRoot().listMaterials()) if (!m.getMetallicRoughnessTexture()) m.setMetallicFactor(0).setRoughnessFactor(1);
  if (config.slideDoors) console.log(`${name}: ${splitSlideDoors(doc, config.slideDoors)} dørblad-trekanter skilt ut`);
  // Tunge modeller (f.eks. AI-genererte): færre trekanter, med liten synlig feil.
  if (config.simplify) {
    await MeshoptSimplifier.ready;
    if (config.join) await doc.transform(flatten(), joinParts({ keepNamed: false }));
    if (config.reshade) reshadeBefore(doc, config.reshade); // trekantsuppe med flate normaler (scripts/model-trim.mjs)
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: config.simplify, error: config.simplifyError ?? 0.004, lockBorder: !!config.lockBorder }));
    if (config.reshade) await reshadeAfter(doc, config.reshade);
  }
  // vertexColors: fargene ligger i hjørnene (COLOR_0), som spillet ikke bruker – blir k ensfargede materialer
  // (scripts/model-colors.mjs). Etter forenklingen: kantene mellom fargegruppene ville ellers låst den.
  if (config.vertexColors) {
    console.log(`${name}: ${vertexColorsToMaterials(doc, config.vertexColors)} farger fra hjørnene`);
    for (const m of doc.getRoot().listMaterials()) if (!m.getMetallicRoughnessTexture()) m.setMetallicFactor(0).setRoughnessFactor(1);
    await doc.transform(prune());
  }
  // Normal- og okklusjonskart brukes ikke (lyset bakes per hjørne; world/objects.js leser bare farge og metall/ruhet): ut.
  for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null).setOcclusionTexture(null);
  await doc.transform(prune());
  // alphaMask: blader/nåler som ligger som alphaMode BLEND i kilden (f.eks. snowy_tree_pack) gjøres om til MASK med terskel,
  // og kantfargen spres ut i gjennomsiktige piksler så det ikke blir svarte/faste kanter rundt grenene i world/objects.js.
  if (config.alphaMask) {
    const bled = new Set();
    for (const m of doc.getRoot().listMaterials()) {
      const tex = m.getBaseColorTexture();
      if (!tex) continue;
      m.setAlphaMode('MASK').setAlphaCutoff(config.alphaMask);
      if (bled.has(tex)) continue;
      bled.add(tex);
      tex.setImage(await bleedAlpha(tex.getImage())).setMimeType('image/png');
    }
  }
  // Teksturene: WebP i god kvalitet, høyst textureSize px (forstørres aldri). Optimaliseringen under rører dem ikke.
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [config.textureSize ?? TEXTURE.SIZE, config.textureSize ?? TEXTURE.SIZE], quality: TEXTURE.QUALITY }));
  const tmp = join(tmpdir(), `liminal-model-${name}.glb`);
  await io.write(tmp, doc);

  execFileSync(
    process.execPath,
    [
      'node_modules/@gltf-transform/cli/bin/cli.js',
      'optimize',
      tmp,
      out,
      '--compress', 'meshopt',
      '--texture-compress', 'false', // gjort over (textureCompress)
      // The baked object loader needs explicit geometry rather than instanced nodes.
      '--instance', String(config.instance ?? true),
      ...(config.slideDoors || config.keepNamed ? ['--join-named', 'false'] : []),
      '--simplify', 'false',
    ],
    { stdio: 'inherit' },
  );
  rmSync(tmp, { force: true });
  console.log(`${name}: ${(statSync(out).size / 1024).toFixed(0)} kB → ${out}`);
}
