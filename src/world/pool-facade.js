// Utvendig hyttefasade og takskjegg på østsiden av Pool Day-hallen (sett fra utebassenget):
// lukker hele hallveggen fra z = 0 til z = 28 (både til venstre og høyre for glassveggene) med
// horisontalt sedertrepanel, mørkt takskjegg med varme spotter og snøkanter på steinkanten rundt.
import * as THREE from 'three';
import { OUTDOOR } from '../gen/pool-sauna.js';

/** Prosedyrell 512×512 horisontal nordisk trepanel-tekstur (varmt sedertre med åring og skyggefuger). */
function chaletWoodTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const planks = 8;
  const ph = S / planks;
  let s = 4219;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const tone = (rand() - 0.5) * 18;
    const r = Math.round(142 + tone);
    const gr = Math.round(104 + tone * 0.8);
    const b = Math.round(70 + tone * 0.6);
    const grad = g.createLinearGradient(0, y, 0, y + ph);
    grad.addColorStop(0, `rgb(${r + 12},${gr + 9},${b + 6})`);
    grad.addColorStop(0.55, `rgb(${r},${gr},${b})`);
    grad.addColorStop(0.92, `rgb(${r - 16},${gr - 12},${b - 9})`);
    grad.addColorStop(1, '#2c1f15');
    g.fillStyle = grad;
    g.fillRect(0, y, S, ph);
    // Fin horisontal treåring langs plankene.
    g.fillStyle = 'rgba(42,26,14,0.12)';
    for (let k = 0; k < 14; k++) {
      g.fillRect(0, y + 4 + rand() * (ph - 10), S, 1 + rand() * 2);
    }
    // Skarp skyggefuge nederst på hvert bord.
    g.fillStyle = 'rgba(22,14,8,0.65)';
    g.fillRect(0, y + ph - 3, S, 3);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

/** Lager et verdens-UV-tilpasset plan vendt mot +x (øst, ut mot utebassenget). */
function facadePanel(x, z0, z1, y0, y1, mat) {
  const w = z1 - z0;
  const h = y1 - y0;
  const geo = new THREE.PlaneGeometry(w, h);
  // Skaler UV-ene i meter (1 repetisjon = 2,4 m × 1,6 m) så bordgangene flukter over alle felt.
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = (z0 + uv.getX(i) * w) / 2.4;
    const v = (y0 + uv.getY(i) * h) / 1.6;
    uv.setXY(i, u, v);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
  mesh.rotation.y = Math.PI / 2;
  return mesh;
}

/**
 * Bygger hele hyttefasaden på østveggen + takskjegg + snøkanter på den lave steinkanten.
 * Returnerer { group, update(daylight), dispose() }.
 */
export function createChaletFacade() {
  const group = new THREE.Group();
  group.name = 'chaletFacade';
  const { DECK } = OUTDOOR;
  const cx = (DECK.x0 + DECK.x1 + 1) / 2;
  const cz = (DECK.z0 + DECK.z1 + 1) / 2;

  const woodTex = chaletWoodTexture();
  const woodMat = new THREE.MeshBasicMaterial({ map: woodTex });
  const fasciaMat = new THREE.MeshBasicMaterial({ color: '#322b26' });
  const trimMat = new THREE.MeshBasicMaterial({ color: '#3b3530' });
  const snowCapMat = new THREE.MeshBasicMaterial({ color: '#eef3f8' });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe4b8', toneMapped: false });

  const fx = 35.98;
  // Komplett fasade mot øst (x = 35,98) fra z = -0,2 (nord) til z = 28 (sør):
  // venstre og høyre vegg stenger helt for innsyn til innvendige bakflater; midtfelt over glass og sluse flukter sømløst.
  const parts = [
    facadePanel(fx, -0.2, 3.02, 0.0, 6.12, woodMat),      // høyre fløy (nord for utebassenget)
    facadePanel(fx, 10.98, 28.0, 0.0, 6.12, woodMat),     // venstre fløy (sør for utebassenget)
    facadePanel(fx, 2.98, 11.02, 3.84, 6.12, woodMat),    // overglass-fasade
    facadePanel(fx, 5.98, 8.02, 3.24, 3.88, woodMat),     // overligger rett over plaststrimlene
  ];

  // Mørke lister rundt overkant av glassvegger og sluse + takskjegg med utstikk over hele østveggen.
  const trims = [
    new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 2.08), trimMat),   // mørk bjelke over slusen
    new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 8.12), trimMat),   // mørk bjelke over glassveggene
    new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 28.4), fasciaMat), // takskjegg langs hele hallen
    new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.14, 28.5), snowCapMat), // snøkant oppå takskjegget
    // Snøkanter på toppen av den lave steinkanten (y = 2,52 m) rundt utebassenget.
    new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.12, 0.48), snowCapMat),
    new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.12, 0.48), snowCapMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 9.6), snowCapMat),
  ];
  trims[0].position.set(fx + 0.02, 3.26, 7.0);
  trims[1].position.set(fx + 0.02, 3.86, 7.0);
  trims[2].position.set(fx + 0.34, 6.14, 13.9);
  trims[3].position.set(fx + 0.36, 6.32, 13.9);
  trims[4].position.set(cx, 2.54, DECK.z0 - 0.22);
  trims[5].position.set(cx, 2.54, DECK.z1 + 1.22);
  trims[6].position.set(DECK.x1 + 1.22, 2.54, cz);

  // Diskrete varme downlights under takskjegget over utebassenget.
  const lampGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14);
  const lamps = [4.5, 7.0, 9.5].map((z) => {
    const m = new THREE.Mesh(lampGeo, lampMat);
    m.position.set(fx + 0.42, 6.01, z);
    return m;
  });

  for (const m of [...parts, ...trims, ...lamps]) group.add(m);

  return {
    group,
    update(daylight) {
      const k = Math.max(0.24, 0.28 + daylight * 0.72);
      woodMat.color.setRGB(k, k * 0.98, k * 0.95);
      fasciaMat.color.setRGB(0.2 * k, 0.17 * k, 0.15 * k);
      trimMat.color.setRGB(0.23 * k, 0.21 * k, 0.19 * k);
      snowCapMat.color.setRGB(0.92 * k, 0.95 * k, 0.99 * k);
    },
    dispose() {
      for (const m of [...parts, ...trims]) m.geometry.dispose();
      lampGeo.dispose();
      woodTex.dispose();
      woodMat.dispose();
      fasciaMat.dispose();
      trimMat.dispose();
      snowCapMat.dispose();
      lampMat.dispose();
      group.removeFromParent();
    },
  };
}
