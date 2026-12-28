// Dugg på glasset i Pool Day: om kvelden og natten (og når det snør) dugger vinduene mot nord og øst, tettest nederst og i kantene. Hold R
// og se på ruta (nær nok), så tegner man med fingeren – streken tørker bort duggen, og den dugger sakte igjen. Krittet (view3d/chalk-marks.js)
// tegner aldri på vinduer, så R gjør dette der. Hver rute er et lerret: et fast duggmønster (base), en maske med det som er tørket bort
// (mask, som blekner), det man tegnet før (ghost: står svakt igjen, og en gang iblant et svar skrevet fra utsiden – core/pool-fog-trail.js)
// og det som vises (base minus mask og litt av ghost). Strekene tas vare på (takeStrokes) og huskes til neste besøk.
import * as THREE from 'three';
import { POOL_DAY } from '../gen/pool-day.js';

/** Piksler per meter, rekkevidde (m), fingerens bredde (m), hvor fort duggen kommer tilbake (per oppdatering), og hvor ofte (s). */
export const FOG = Object.freeze({ PX: 64, REACH: 1.8, FINGER: 0.03, REFOG: 0.02, EVERY: 0.5, IN: 0.02, GHOST: 0.55 }); // GHOST: hvor tydelig det fra før står

/** Glassflatene: nordveggen og østveggen ved terrassen, litt inn i rommet. axis: hvilken akse flaten står vinkelrett på. */
function panes() {
  const { W, HEIGHT, TERRACE } = POOL_DAY;
  return [
    { axis: 'z', at: 1 + FOG.IN, from: 1, to: W - 1, y0: 0, y1: HEIGHT, inward: 1 },
    { axis: 'x', at: W - 1 - FOG.IN, from: 11, to: TERRACE.z1 + 1, y0: TERRACE.floor, y1: HEIGHT, inward: -1 },
  ];
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  return c;
}

/** Duggmønsteret: tett i en stripe nederst, nesten klart over (man ser ut), tettere ut mot sidene, og noen skyer av dugg nede. */
function paintBase(c, rand) {
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, c.height, 0, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.1, 'rgba(255,255,255,0.6)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.03)');
  grad.addColorStop(1, 'rgba(255,255,255,0.08)');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  for (const side of [0, c.width]) {
    const edge = g.createLinearGradient(side, 0, side === 0 ? FOG.PX * 0.6 : c.width - FOG.PX * 0.6, 0);
    edge.addColorStop(0, 'rgba(255,255,255,0.35)');
    edge.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = edge;
    g.fillRect(0, 0, c.width, c.height);
  }
  for (let k = 0; k < (c.width * c.height) / (FOG.PX * FOG.PX * 1.5); k++) {
    const [x, y, r] = [rand() * c.width, c.height * (0.7 + 0.3 * rand()), FOG.PX * (0.2 + 0.5 * rand())];
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, 'rgba(255,255,255,0.22)');
    blot.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

export class PoolFog {
  constructor() {
    this.panes = [];
    this.amount = 0;
    this.refogIn = 0;
    this.last = null; // forrige punkt i streken: { pane, u, v }
    this.strokes = []; // strekene dette besøket (takeStrokes)
  }

  /** Verdenen som vises: én flate med lerret per rute. */
  /** Verdenen som vises. trail: det som ble tegnet før (core/pool-fog-trail.js), reply: et svar under det (replyFor), eller null. */
  attach(world, trail = [], reply = null) {
    this.dispose();
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const p of panes()) {
      const [w, h] = [Math.round((p.to - p.from) * FOG.PX), Math.round((p.y1 - p.y0) * FOG.PX)];
      const base = canvas(w, h), mask = canvas(w, h), out = canvas(w, h);
      paintBase(base, rand);
      const map = new THREE.CanvasTexture(out);
      map.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: '#e8eef2' });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.to - p.from, p.y1 - p.y0), material);
      const mid = (p.from + p.to) / 2, ymid = (p.y0 + p.y1) / 2;
      if (p.axis === 'z') mesh.position.set(mid, ymid, p.at);
      else {
        mesh.position.set(p.at, ymid, mid);
        mesh.rotation.y = -Math.PI / 2; // mot vest, inn i hallen
      }
      mesh.name = 'glassFog';
      mesh.visible = false;
      world.group.add(mesh);
      this.panes.push({ ...p, base, mask, ghost: canvas(w, h), out, map, material, mesh, dirty: true, wiped: 0 });
    }
    this._ghosts(trail, reply);
  }

  /** Det som ble tegnet før, og svaret: i ghost, som står svakt igjen (FOG.GHOST). */
  _ghosts(trail, reply) {
    for (const { pane, pts } of trail) {
      const g = this.panes[pane]?.ghost.getContext('2d');
      if (!g) continue;
      Object.assign(g, { strokeStyle: '#fff', lineWidth: FOG.FINGER * FOG.PX, lineCap: 'round', lineJoin: 'round' });
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let k = 2; k + 1 < pts.length; k += 2) g.lineTo(pts[k], pts[k + 1]);
      if (pts.length === 2) g.lineTo(pts[0] + 0.01, pts[1]);
      g.stroke();
    }
    const g = reply && this.panes[reply.pane]?.ghost.getContext('2d');
    if (!g) return;
    g.save(); // skrevet fra utsiden: speilvendt sett innenfra
    g.translate(reply.u, Math.min(reply.v, this.panes[reply.pane].ghost.height - 30));
    g.scale(-1, 1);
    Object.assign(g, { fillStyle: '#fff', font: `italic ${Math.round(FOG.PX * 0.45)}px "Segoe UI", Arial, sans-serif`, textAlign: 'center', textBaseline: 'middle' });
    g.fillText(reply.text, 0, 0);
    g.restore();
  }

  /** Strekene tegnet siden sist (til core/pool-fog-trail.js): [{ pane, pts }]. */
  takeStrokes() {
    const out = this.strokes.filter((s) => s.pts.length >= 2);
    this.strokes = [];
    return out;
  }

  /** Der man ser på ruta (innenfor rekkevidde): { pane, u, v } i piksler, eller null. */
  _aim(camera) {
    const eye = camera.position, look = camera.getWorldDirection(new THREE.Vector3());
    for (const p of this.panes) {
      const k = p.axis === 'z' ? look.z : look.x;
      if (k * p.inward >= 0) continue; // ser bort fra ruta
      const t = (p.at - (p.axis === 'z' ? eye.z : eye.x)) / k;
      if (!(t > 0) || t > FOG.REACH) continue;
      const along = p.axis === 'z' ? eye.x + look.x * t : eye.z + look.z * t;
      const y = eye.y + look.y * t;
      if (along < p.from || along > p.to || y < p.y0 || y > p.y1) continue;
      // Begge flatene har u langs aksen de ligger langs (nord: +x, øst: +z – dreid mot vest er venstre kant i nord).
      const u = (along - p.from) * FOG.PX;
      return { pane: p, u, v: (p.y1 - y) * FOG.PX };
    }
    return null;
  }

  /** Hintet når man står ved en dugget rute (nær nok til å tegne), eller null. */
  prompt(camera) {
    return this.amount > 0.15 && this._aim(camera) ? 'Hold R – draw in the fog' : null;
  }

  /**
   * Hver ramme: amount (0–1) er hvor duggete det er nå, drawing om R holdes, light [r, g, b] er lyset inne (duggen lyser ikke av seg
   * selv). Returnerer om man tegner i duggen nå (da tegner ikke krittet).
   */
  update(dt, { amount, drawing, camera, light }) {
    this.amount = amount;
    for (const p of this.panes) {
      p.mesh.visible = amount > 0.02;
      p.material.opacity = Math.min(0.75, amount * 0.75);
      p.material.color.setRGB(...light.map((v) => Math.min(1, 0.25 + v * 0.75)));
    }
    let drew = false;
    const aim = drawing && amount > 0.15 ? this._aim(camera) : null;
    if (aim) {
      const g = aim.pane.mask.getContext('2d');
      g.strokeStyle = '#fff';
      g.lineWidth = FOG.FINGER * FOG.PX;
      g.lineCap = 'round';
      g.beginPath();
      const from = this.last?.pane === aim.pane ? this.last : aim;
      g.moveTo(from.u, from.v);
      g.lineTo(aim.u + 0.01, aim.v);
      g.stroke();
      Object.assign(aim.pane, { dirty: true, wiped: 120 });
      drew = true;
      const pane = this.panes.indexOf(aim.pane); // strøket huskes (core/pool-fog-trail.js)
      if (this.last?.pane !== aim.pane) this.strokes.push({ pane, pts: [] });
      this.strokes[this.strokes.length - 1].pts.push(Math.round(aim.u), Math.round(aim.v));
    }
    this.last = aim;
    this.refogIn -= dt;
    if (this.refogIn <= 0) {
      this.refogIn = FOG.EVERY;
      for (const p of this.panes) {
        if (p.wiped <= 0) continue;
        p.wiped -= FOG.EVERY;
        const g = p.mask.getContext('2d');
        g.globalCompositeOperation = 'destination-out'; // det tørkede blekner: duggen kommer tilbake
        g.globalAlpha = FOG.REFOG;
        g.fillRect(0, 0, p.mask.width, p.mask.height);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
        p.dirty = true;
      }
    }
    for (const p of this.panes) if (p.dirty && p.mesh.visible) this._compose(p);
    return drew;
  }

  /** Det som vises: duggmønsteret minus det som er tørket bort. */
  _compose(p) {
    const g = p.out.getContext('2d');
    g.clearRect(0, 0, p.out.width, p.out.height);
    g.drawImage(p.base, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(p.mask, 0, 0);
    g.globalAlpha = FOG.GHOST; // det man tegnet før: svakt
    g.drawImage(p.ghost, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    p.map.needsUpdate = true;
    p.dirty = false;
  }

  dispose() {
    for (const p of this.panes) {
      p.mesh.removeFromParent();
      p.mesh.geometry.dispose();
      p.material.dispose();
      p.map.dispose();
    }
    this.panes = [];
    this.last = null;
  }
}
