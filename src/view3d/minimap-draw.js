// Tegningen av kartet i Noclip (view3d/minimap.js): det man har sett i hvert område som et lite bilde med én piksel per rute
// (bygges på nytt bare når noe nytt er sett, zone.mapDirty), skalert opp uten utjevning – så også det store kartet over nesten
// hele skjermen er billig å tegne. Oppå: brevene, skjøtene mellom nivåene, pilen der man står og tekstene.
import { TILE } from '../core/level.js';
import { seenWall } from '../world/discover.js';
import { seamEast } from '../gen/zones.js';
import { LETTER } from '../gen/letters.js';
import { noclipName } from '../gen/noclip-names.js';
import { compileBridge } from '../core/curved-bridges.js';

const FLOOR = [236, 226, 186, 200];
const WATER = [150, 196, 206, 215];
const WALL = [150, 132, 88, 242]; // lysere enn bakgrunnen, mørkere enn gulvet
const INK = 'rgba(255, 246, 214, 0.9)';
const DIM = 'rgba(255, 246, 214, 0.6)';
const ARROW = '#c0392b';

/** Bildet av det man har sett i området, én piksel per rute. */
function zoneImage(zone) {
  const { level, seen } = zone;
  if (zone.mapImage && !zone.mapDirty) return zone.mapImage;
  const c = (zone.mapImage ??= Object.assign(document.createElement('canvas'), { width: level.w, height: level.h }));
  const g = c.getContext('2d');
  const img = g.createImageData(level.w, level.h);
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      const i = z * level.w + x;
      const color = seen[i] ? (level.tiles[i] === TILE.WATER ? WATER : FLOOR) : seenWall(level, seen, x, z) ? WALL : null;
      if (color) img.data.set(color, i * 4);
    }
  }
  g.putImageData(img, 0, 0);
  zone.mapDirty = false;
  return c;
}

/**
 * Tegner kartet. o: { W, H (skjermpunkter), scale (px per meter), center [x, z], big, touch, zones, walker,
 * info { depth, best, distance, name } }
 */
export function drawMap(g, o) {
  const { W, H, scale, center: [cx, cz], zones, walker: w, big } = o;
  const sx = (x) => W / 2 + (x - cx) * scale;
  const sz = (z) => H / 2 + (z - cz) * scale;
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  for (const zone of zones.list) {
    if (!zone?.seen || !zone.offset) continue;
    const [ox, oz] = zone.offset;
    g.drawImage(zoneImage(zone), sx(ox), sz(oz), zone.level.w * scale, zone.level.h * scale);
    drawBridges(g, zone, sx, sz);
    markers(g, zone, sx, sz, scale);
  }
  seams(g, o, sx);
  arrow(g, o, sx(w.x), sz(w.z));
  if (big) frameText(g, o);
  else smallText(g, o);
}

/** Tegner buede gangbroer og balkonger (core/curved-bridges.js) oppå kartet bare der rutene er sett. */
function drawBridges(g, { level, seen, offset: [ox, oz] }, sx, sz) {
  if (!level.bridges?.length) return;
  const seenAt = (x, z) => {
    const gx = Math.floor(x);
    const gz = Math.floor(z);
    return gx >= 0 && gz >= 0 && gx < level.w && gz < level.h && seen[gz * level.w + gx];
  };
  g.save();
  g.fillStyle = 'rgba(246, 236, 200, 0.92)';
  g.strokeStyle = 'rgba(130, 108, 66, 0.9)';
  g.lineWidth = 1;
  for (const b of level.bridges) {
    const c = compileBridge(b);
    if (c.kind === 'ribbon') {
      const { left, right } = c;
      let i = 0;
      while (i < left.length - 1) {
        const mx = (left[i][0] + right[i][0] + left[i + 1][0] + right[i + 1][0]) / 4;
        const mz = (left[i][1] + right[i][1] + left[i + 1][1] + right[i + 1][1]) / 4;
        if (!seenAt(mx, mz)) { i++; continue; }
        let j = i + 1;
        while (j < left.length - 1) {
          const nx = (left[j][0] + right[j][0] + left[j + 1][0] + right[j + 1][0]) / 4;
          const nz = (left[j][1] + right[j][1] + left[j + 1][1] + right[j + 1][1]) / 4;
          if (!seenAt(nx, nz)) break;
          j++;
        }
        g.beginPath();
        g.moveTo(sx(ox + left[i][0]), sz(oz + left[i][1]));
        for (let k = i + 1; k <= j; k++) g.lineTo(sx(ox + left[k][0]), sz(oz + left[k][1]));
        for (let k = j; k >= i; k--) g.lineTo(sx(ox + right[k][0]), sz(oz + right[k][1]));
        g.closePath();
        g.fill();
        g.stroke();
        i = j;
      }
      continue;
    }
    if (!seenAt(c.center[0], c.center[1] + c.dir * 1.5)) continue;
    g.beginPath();
    c.outline.forEach(([x, z], i) => (i ? g.lineTo(sx(ox + x), sz(oz + z)) : g.moveTo(sx(ox + x), sz(oz + z))));
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}

/** Ikoner på kartet for det man har sett: brev, Surveyor-kassetter, aktiv port/nøkkel og Ellis-spor. */
function markers(g, { level, seen, offset: [ox, oz] }, sx, sz, scale) {
  const s = Math.max(4, scale * 0.9);
  g.lineWidth = 1;
  for (const o of level.objects) {
    if (o.taken || !seen[o.z * level.w + o.x]) continue;
    const [cx, cy] = [sx(ox + o.x + 0.5), sz(oz + o.z + 0.5)];
    if (o.id === LETTER.ID) {
      g.fillStyle = '#fbfaf5';
      g.strokeStyle = 'rgba(40, 34, 20, 0.9)';
      g.fillRect(cx - s / 2, cy - s * 0.65, s, s * 1.3);
      g.strokeRect(cx - s / 2, cy - s * 0.65, s, s * 1.3);
    } else if (o.surveyor) {
      g.fillStyle = '#f3a833';
      g.strokeStyle = 'rgba(40, 26, 8, 0.9)';
      g.fillRect(cx - s * 0.7, cy - s * 0.45, s * 1.4, s * 0.9);
      g.strokeRect(cx - s * 0.7, cy - s * 0.45, s * 1.4, s * 0.9);
    } else if (o.gate) {
      g.fillStyle = '#5ce1e6';
      g.strokeStyle = 'rgba(10, 36, 40, 0.9)';
      g.beginPath();
      g.moveTo(cx, cy - s * 0.75);
      g.lineTo(cx + s * 0.75, cy);
      g.lineTo(cx, cy + s * 0.75);
      g.lineTo(cx - s * 0.75, cy);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (o.ellisCamp && o.id !== 'mug' && o.id !== 'binder' && o.id !== 'alarmclock' && o.id !== 'kettle') {
      g.strokeStyle = 'rgba(245, 240, 224, 0.85)';
      const r = Math.max(2.5, s * 0.45);
      g.beginPath();
      g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r);
      g.moveTo(cx + r, cy - r); g.lineTo(cx - r, cy + r);
      g.stroke();
    }
  }
  if (level.gate && !level.gate.open && seen[level.gate.door]) {
    const gx = level.gate.door % level.w;
    const gz = Math.floor(level.gate.door / level.w);
    const [cx, cy] = [sx(ox + gx + 0.5), sz(oz + gz + 0.5)];
    g.fillStyle = '#e8c75a';
    g.strokeStyle = 'rgba(40, 32, 12, 0.9)';
    g.fillRect(cx - s * 0.55, cy - s * 0.55, s * 1.1, s * 1.1);
    g.strokeRect(cx - s * 0.55, cy - s * 0.55, s * 1.1, s * 1.1);
  }
}

/** Skjøtene mellom nivåene (stiplet), og på det store kartet nivået øverst over hvert område. */
function seams(g, { W, H, big, zones }, sx) {
  g.save();
  g.strokeStyle = 'rgba(255, 246, 214, 0.45)';
  g.setLineDash([4, 4]);
  g.font = '600 12px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = DIM;
  zones.list.forEach((zone, i) => {
    if (!zone?.offset) return;
    const west = sx(zone.offset[0]);
    const east = sx(zone.offset[0] + seamEast(zone.level));
    if (east > 0 && east < W && zones.list[i + 1]) {
      g.beginPath();
      g.moveTo(east, 0);
      g.lineTo(east, H);
      g.stroke();
    }
    if (!big || west > W || east < 0) return;
    const mid = Math.min(W - 70, Math.max(70, (Math.max(0, west) + Math.min(W, east)) / 2));
    g.fillText(zone.store ? 'THE STORE' : `LEVEL ${i + 1}`, mid, 62); // gen/end-store.js
    const place = !zone.store && noclipName(i + 1);
    if (place) {
      g.font = 'italic 500 10.5px system-ui, sans-serif';
      g.fillText(place, mid, 76);
      g.font = '600 12px system-ui, sans-serif';
    }
  });
  g.restore();
}

/** Pilen der man står: blikket er (−sin yaw, −cos yaw) i x/z. Er kartet flyttet så langt at man er utenfor, står den i kanten. */
function arrow(g, { W, H, big, walker }, x, y) {
  const m = 14;
  const [ax, ay] = [Math.min(W - m, Math.max(m, x)), Math.min(H - m, Math.max(m, y))];
  const k = big ? 1.5 : 1;
  g.save();
  g.translate(ax, ay);
  if (big) {
    g.fillStyle = 'rgba(192, 57, 43, 0.22)';
    g.beginPath();
    g.arc(0, 0, 14, 0, Math.PI * 2);
    g.fill();
  }
  g.rotate(-walker.yaw);
  g.scale(k, k);
  g.fillStyle = ARROW;
  g.beginPath();
  g.moveTo(0, -7);
  g.lineTo(5, 5);
  g.lineTo(0, 2.5);
  g.lineTo(-5, 5);
  g.closePath();
  g.fill();
  g.restore();
}

const where = ({ zones, info }) => (zones.zone?.store ? 'THE STORE' : `LEVEL ${info.depth}`);

/** Det lille, runde kartet: hvor dypt man er, nederst. */
function smallText(g, o) {
  const text = `${where(o)} · ${Math.round(o.info.distance ?? 0)} m`;
  g.save();
  g.font = '600 10px system-ui, sans-serif';
  g.textAlign = 'center';
  const tw = g.measureText(text).width + 14;
  g.fillStyle = 'rgba(10, 9, 6, 0.6)';
  g.fillRect(o.W / 2 - tw / 2, o.H - 36, tw, 16);
  g.fillStyle = INK;
  g.fillText(text, o.W / 2, o.H - 24);
  g.restore();
}

/** Det store kartet: nivået og navnet øverst til venstre, hvor langt man er kommet til høyre, og forklaring og taster nederst. */
function frameText(g, o) {
  const { W, H, info } = o;
  g.save();
  g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.font = '700 16px system-ui, sans-serif';
  const head = where(o);
  g.fillText(head, 20, 26);
  if (info.name) {
    const at = 20 + g.measureText(head).width + 10;
    g.font = 'italic 500 14px system-ui, sans-serif';
    g.fillStyle = DIM;
    g.fillText(info.name, at, 26);
  }
  g.font = '500 13px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillStyle = INK;
  g.fillText(`${Math.round(info.distance ?? 0)} m in · deepest: LEVEL ${info.best}`, W - 20, 26);
  // Nederst: forklaringen til venstre (når det er plass), tastene til høyre.
  g.font = '500 12px system-ui, sans-serif';
  g.fillStyle = DIM;
  g.fillText(o.touch ? 'Drag to move the map · Pinch to zoom · Tap to close' : 'Scroll: zoom · Hold right mouse button: move the map · M: close', W - 20, H - 20);
  if (W > 760) legend(g, H - 20);
  g.restore();
}

/** Forklaringen: pilen, brevet, vannet og skjøten. */
function legend(g, y) {
  g.textAlign = 'left';
  let x = 20;
  const item = (draw, text) => {
    draw(x + 6);
    g.fillStyle = 'rgba(255, 246, 214, 0.6)';
    g.fillText(text, x + 18, y);
    x += 18 + g.measureText(text).width + 18;
  };
  item((c) => { g.fillStyle = ARROW; g.beginPath(); g.moveTo(c, y - 6); g.lineTo(c + 5, y + 5); g.lineTo(c - 5, y + 5); g.fill(); }, 'You');
  item((c) => { g.fillStyle = '#fbfaf5'; g.fillRect(c - 3, y - 5, 7, 10); }, 'Letter');
  item((c) => { g.fillStyle = '#f3a833'; g.fillRect(c - 5, y - 3, 10, 6); }, 'Tape');
  item((c) => { g.fillStyle = '#5ce1e6'; g.beginPath(); g.moveTo(c, y - 5); g.lineTo(c + 5, y); g.lineTo(c, y + 5); g.lineTo(c - 5, y); g.closePath(); g.fill(); }, 'Key');
  item((c) => { g.fillStyle = `rgba(${WATER.slice(0, 3)}, 0.85)`; g.fillRect(c - 5, y - 5, 10, 10); }, 'Water');
  item((c) => { g.strokeStyle = 'rgba(255, 246, 214, 0.6)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(c, y - 7); g.lineTo(c, y + 7); g.stroke(); g.setLineDash([]); }, 'Way to the next level');
}
