// Lysene i flyturen (gen/flight.js): røde lys på tynne master opp fra takene langs veien (flight.route) – de blinker etter hverandre i
// retningen man skal, som om noen viser vei – og ved rullebanen innflygingslys på høye master under glidebanen (et gult blink som løper
// mot banen), kantlys langs banen, grønne lys over terskelen, merking i hvitt på betongen og de fire lysene ved terskelen som viser om
// man ligger høyt eller lavt (world/flight-approach.js papiLights). Lampene er sprites uten tåke og uten å legges til (lyse lys forsvinner
// mot den lyse disen), så de synes på lang avstand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cityTop } from './flight-city.js';
import { runwayOf, approachState, papiLights, APPROACH } from './flight-approach.js';

const LIGHTS = {
  STEP: 30, // m mellom de røde lysene
  BELOW: 3, // m under veien: lampen på masten
  APPROACH: [30, 250, 22], // m før terskelen: fra, til, mellom innflygingslysene
  EDGE: 6, // m mellom kantlysene
  RED: '#ff1408', WHITE: '#fff6dc', AMBER: '#ffb43a', GREEN: '#2bff6a', EDGE_COLOR: '#ffc45c', MAST: '#4f4846', PAINT: '#d9d3c8',
};

/** En rund glød (canvas) for alle lampene. */
function glow() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.4)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** Punktene langs veien hver `step` m: [{ x, y, z }] (y = høyden på veien). */
function along(route, step, from = step) {
  const out = [];
  let left = from;
  for (let i = 0; i < route.length - 1; i++) {
    const [a, b] = [route[i], route[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = left; s <= len; s += step) {
      const t = s / len;
      out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t });
    }
    left = (left - len) % step;
    if (left < 0) left += step;
  }
  return out;
}

/** { group, update(time, plane), dispose() }. index: byen (world/flight-city.js cityIndex), for hvor mastene står. */
export function createFlightLights(flight, index) {
  const group = new THREE.Group();
  group.name = 'flightLights';
  const map = glow();
  const materials = [];
  const sprite = (x, y, z, color, size, shared) => {
    const material = shared ?? new THREE.SpriteMaterial({ map, color, depthWrite: false, fog: false, transparent: true });
    if (!shared) materials.push(material);
    const s = new THREE.Sprite(material);
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    s.renderOrder = 5;
    group.add(s);
    return s;
  };
  const masts = [];
  const mast = (x, z, top) => masts.push(new THREE.BoxGeometry(0.22, top - cityTop(index, x, z, top - 1), 0.22).translate(x, (top + cityTop(index, x, z, top - 1)) / 2, z));
  const rw = runwayOf(flight);
  // De røde lysene langs veien, fram til innflygingen.
  const approachFrom = rw.start + LIGHTS.APPROACH[1];
  const red = along(flight.route, LIGHTS.STEP, 20).filter((p) => !(Math.abs(p.x - rw.x) < 1 && p.z < approachFrom + 20)).map((p) => {
    mast(p.x, p.z, p.y - LIGHTS.BELOW);
    return sprite(p.x, p.y - LIGHTS.BELOW + 0.4, p.z, LIGHTS.RED, 3.6);
  });
  // Innflygingslysene: på høye master langs midtlinjen, litt under glidebanen.
  const [a0, a1, aStep] = LIGHTS.APPROACH;
  const rabbit = [];
  for (let d = a1; d >= a0; d -= aStep) {
    const y = rw.y + d * rw.glide - 4;
    mast(rw.x, rw.start + d, y);
    rabbit.push(sprite(rw.x, y + 0.3, rw.start + d, LIGHTS.AMBER, 2.4));
    for (const s of [-1, 1]) sprite(rw.x + s * 3, y + 0.3, rw.start + d, LIGHTS.AMBER, 1.2, null).material.opacity = 0.8;
  }
  // Kantlysene og terskelen.
  const edge = new THREE.SpriteMaterial({ map, color: LIGHTS.EDGE_COLOR, depthWrite: false, fog: false, transparent: true, opacity: 0.9 });
  const green = new THREE.SpriteMaterial({ map, color: LIGHTS.GREEN, depthWrite: false, fog: false, transparent: true });
  materials.push(edge, green);
  const [x0, z0, x1] = flight.landing;
  for (let z = rw.start - 1; z > z0 + 1; z -= LIGHTS.EDGE) for (const x of [x0 + 0.2, x1 + 0.8]) sprite(x, rw.y + 0.25, z, null, 0.9, edge);
  for (let x = x0 + 0.5; x <= x1 + 0.5; x += 1.5) sprite(x, rw.y + 0.25, rw.start - 0.3, null, 0.8, green);
  // De fire lysene ved terskelen (ytterst først), på vestkanten av banen.
  const papi = APPROACH.PAPI.map((_, k) => sprite(x0 + 0.6 + k * 1.1, rw.y + 0.55, rw.start - APPROACH.PAPI_AT, LIGHTS.RED, 1.8));
  // Merkingen: tersklene (pianotangenter), siktepunktet og midtlinjen.
  const paint = [];
  const stripe = (x, z, w, d) => paint.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, rw.y + 0.012, z));
  for (let k = 0; k < 8; k++) stripe(x0 + 1.5 + k * (rw.half * 2 - 3) / 7.5 + 0.4, rw.start - 9, 0.8, 12);
  for (const s of [-1, 1]) stripe(rw.x + s * 3.2, rw.start - 32, 1.8, 10);
  for (let z = rw.start - 22; z > z0 + 8; z -= 14) stripe(rw.x, z, 0.4, 7);
  const paintMat = new THREE.MeshBasicMaterial({ color: LIGHTS.PAINT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mastMat = new THREE.MeshBasicMaterial({ color: LIGHTS.MAST });
  materials.push(paintMat, mastMat);
  const meshes = [new THREE.Mesh(mergeGeometries(paint), paintMat), new THREE.Mesh(mergeGeometries(masts), mastMat)];
  group.add(...meshes);
  group.traverse((o) => (o.userData.noClip = true));
  const colors = [new THREE.Color(LIGHTS.RED), new THREE.Color(LIGHTS.WHITE)];
  return {
    group,
    update(time, plane) {
      red.forEach((s, i) => { // blinket løper fram langs veien
        const phase = (((time * 0.9 - i * 0.12) % 1) + 1) % 1;
        s.material.opacity = 0.55 + 0.45 * Math.max(0, 1 - phase * 6);
      });
      rabbit.forEach((s, i) => {
        const phase = (((time * 1.6 - i * 0.09) % 1) + 1) % 1;
        s.material.opacity = 0.5 + 0.5 * Math.max(0, 1 - phase * 9);
      });
      const lights = papiLights(approachState(plane, rw).angle);
      papi.forEach((s, k) => s.material.color.copy(colors[lights[k] ? 1 : 0]));
    },
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      for (const m of materials) m.dispose();
      map.dispose();
    },
  };
}
