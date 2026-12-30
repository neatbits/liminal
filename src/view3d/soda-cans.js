// Flygende brusbokser som skytes ut av brusmaskinene (`soda`) når man trykker E (view3d/noclip-props.js):
// Fem originale 80/90-talls retro-smaker med aluminiumstopp, skikkelig bue ut fra luken, vegg- og gulvsprett,
// rulling og syntetisert metallisk boks-klirr. Fungerer i alle gåmoduser og rydder seg opp automatisk.
import * as THREE from 'three';
import { FACING } from '../core/object-pose.js';
import { TILE, getTile } from '../core/level.js';
import { groundAt } from '../core/heights.js';
import { posed } from './pose-cache.js';

const CAN_R = 0.034; // m: ekte 33 cl brusboks (6,8 cm diameter, 12 cm høy)
const CAN_H = 0.122;
const GRAVITY = 9.8;
const MAX_CANS = 28;

const FLAVORS = [
  { bg: '#c82828', stripe: '#f4e6c8', name: 'FIZZ' },
  { bg: '#1e68b4', stripe: '#d8f0ff', name: 'TONIC' },
  { bg: '#248c48', stripe: '#e4f8b8', name: 'CITRUS' },
  { bg: '#d8a61e', stripe: '#fff8d4', name: 'LEMON' },
  { bg: '#d85c1e', stripe: '#ffe6c0', name: 'SOLAR' },
];

const active = [];
let sharedBodyGeo = null;
let sharedCapGeo = null;
let sharedSilverMat = null;
const labelMats = new Map();

function canMat(flavor) {
  if (labelMats.has(flavor.name)) return labelMats.get(flavor.name);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = flavor.bg;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = flavor.stripe;
  g.fillRect(0, 38, 128, 22);
  g.fillRect(0, 88, 128, 8);
  g.fillStyle = '#181818';
  g.font = 'bold 16px monospace';
  g.textAlign = 'center';
  g.fillText(flavor.name, 64, 54);
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.fillRect(0, 0, 128, 7);
  g.fillRect(0, 121, 128, 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  labelMats.set(flavor.name, mat);
  return mat;
}

function makeCanMesh(flavor, tint) {
  sharedBodyGeo ??= new THREE.CylinderGeometry(CAN_R, CAN_R, CAN_H, 14, 1, true);
  sharedCapGeo ??= new THREE.CylinderGeometry(CAN_R * 0.94, CAN_R, 0.008, 14);
  sharedSilverMat ??= new THREE.MeshBasicMaterial({ color: '#cfd6dc' });
  const group = new THREE.Group();
  group.name = 'sodaCan';
  const mat = canMat(flavor).clone();
  if (tint) mat.color.copy(tint);
  const silver = sharedSilverMat.clone();
  if (tint) silver.color.multiply(tint);
  const body = new THREE.Mesh(sharedBodyGeo, mat);
  const top = new THREE.Mesh(sharedCapGeo, silver);
  top.position.y = CAN_H * 0.5;
  const bot = new THREE.Mesh(sharedCapGeo, silver);
  bot.position.y = -CAN_H * 0.5;
  group.add(body, top, bot);
  group.userData.ownMats = [mat, silver];
  return group;
}

/** Syntetiserer et kort, sprøtt metall-klirr (utkast eller gulvsprett). */
function playCanClink(audio, strength = 1, kind = 'bounce') {
  const ctx = audio?.ctx;
  if (!ctx || audio.enabled === false) return;
  const now = ctx.currentTime;
  const gain = Math.min(0.28, 0.16 * strength) * (audio.volume ?? 0.8);
  if (gain < 0.005) return;
  const freqs = kind === 'dispense' ? [220, 680, 1480] : [1320 + Math.random() * 240, 2180 + Math.random() * 320];
  const dur = kind === 'dispense' ? 0.16 : 0.11;
  for (const f of freqs) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = kind === 'dispense' && f < 300 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.86, now + dur);
    g.gain.setValueAtTime(gain / freqs.length, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
}

/** Skyter en 3D-brusboks ut av luken nederst på brusmaskinen `prop` med bue, spinn og sprett. */
export function launchSodaCan(viewer, prop) {
  const world = viewer?.world;
  const level = viewer?.walk?.level;
  if (!world?.group || !level || !prop) return;
  const pose = posed(level, prop);
  const [fx, fz] = FACING[pose.rot & 3];
  const [rx, rz] = [-fz, fx];
  const halfFront = Math.abs(fx) * ((pose.w ?? 0.9) / 2) + Math.abs(fz) * ((pose.d ?? 0.9) / 2);
  const flavor = FLAVORS[Math.floor(Math.random() * FLAVORS.length)];
  const sideOff = (Math.random() - 0.5) * 0.24;
  const sx = pose.x + fx * (halfFront + 0.05) + rx * sideOff;
  const sy = pose.y + 0.44;
  const sz = pose.z + fz * (halfFront + 0.05) + rz * sideOff;
  const lit = world.field?.sample?.(sx, sy, sz);
  const tint = lit ? new THREE.Color(Math.min(1.15, Math.max(0.28, lit[0])), Math.min(1.15, Math.max(0.28, lit[1])), Math.min(1.15, Math.max(0.28, lit[2]))) : null;
  const mesh = makeCanMesh(flavor, tint);
  mesh.position.set(sx, sy, sz);
  mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.PI * 0.5);
  world.group.add(mesh);

  const fwdSpeed = 2.6 + Math.random() * 1.6;
  const sideSpeed = (Math.random() - 0.5) * 1.1;
  const upSpeed = 1.6 + Math.random() * 1.1;
  if (viewer.walk.sound) playCanClink(viewer.audio, 1, 'dispense');

  active.push({
    mesh,
    worldGroup: world.group,
    level,
    audio: viewer.walk.sound ? viewer.audio : null,
    vx: fx * fwdSpeed + rx * sideSpeed,
    vy: upSpeed,
    vz: fz * fwdSpeed + rz * sideSpeed,
    ax: (Math.random() - 0.5) * 12,
    ay: (Math.random() - 0.5) * 10,
    az: 8 + Math.random() * 8,
    bounces: 0,
    settled: false,
  });

  while (active.length > MAX_CANS) {
    const old = active.shift();
    old.mesh.removeFromParent();
    for (const m of old.mesh.userData.ownMats ?? []) m.dispose();
  }
}

/** Oppdaterer alle flygende/rullende brusbokser (kalles én gang per ramme fra view3d/viewer.js). */
export function updateSodaCans(dt) {
  if (!active.length || dt <= 0) return;
  const step = Math.min(dt, 0.05);
  for (let i = active.length - 1; i >= 0; i--) {
    const c = active[i];
    if (!c.mesh.parent || !c.worldGroup.parent) {
      c.mesh.removeFromParent();
      active.splice(i, 1);
      continue;
    }
    if (c.settled) continue;
    const p = c.mesh.position;
    c.vy -= GRAVITY * step;
    const nx = p.x + c.vx * step;
    const nz = p.z + c.vz * step;
    if (getTile(c.level, Math.floor(nx), Math.floor(p.z)) === TILE.WALL) { c.vx *= -0.55; }
    else p.x = nx;
    if (getTile(c.level, Math.floor(p.x), Math.floor(nz)) === TILE.WALL) { c.vz *= -0.55; }
    else p.z = nz;
    p.y += c.vy * step;

    const floorY = groundAt(c.level, p.x, p.z) + CAN_R;
    if (p.y <= floorY) {
      p.y = floorY;
      if (Math.abs(c.vy) > 0.65) {
        if (c.bounces < 3) playCanClink(c.audio, Math.min(1, Math.abs(c.vy) / 3.5), 'bounce');
        c.bounces++;
        c.vy = -c.vy * 0.46;
        c.vx *= 0.72;
        c.vz *= 0.72;
        c.ax *= 0.65;
        c.ay *= 0.65;
      } else {
        c.vy = 0;
        const drag = Math.exp(-3.4 * step);
        c.vx *= drag;
        c.vz *= drag;
        c.ax *= drag;
        c.ay *= drag;
        c.az *= drag;
        c.mesh.rotation.z += (Math.PI * 0.5 - c.mesh.rotation.z) * Math.min(1, step * 10);
        if (Math.hypot(c.vx, c.vz) < 0.04) c.settled = true;
      }
    }
    c.mesh.rotation.x += c.ax * step;
    c.mesh.rotation.y += c.ay * step;
    if (c.vy !== 0) c.mesh.rotation.z += c.az * step;
  }
}
