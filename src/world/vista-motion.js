// Bevegelse for utsikts-objekter nede i utilgjengelige rom i Noclip (o.vista):
//   sail   – en båt som seiler tvers over bølgebassenget på ekte dønninger og forsvinner i mørket/tåken før den dukker opp igjen
//   patrol – Den Høye (eller annen figur) som vandrer langsomt fram og tilbake nede i salen/perrongen/labyrinten
//   circle – ender, baderinger eller baller som driver i sakte sirkel nede i bassenget/gropen
//   belt   – en eske på samlebåndet: i jevn fart langs linjen, og fra begynnelsen igjen når den er framme
//   bob    – flytende gjenstand som gynger i takt med bølgene
import { WATER_SURFACE } from '../core/level.js';
import { roomSwell, roomScale, roomWild, swellAt, swellSlope, waveTilt } from './swell.js';

/** Hvor esken er på båndet ved tiden t: { x0, z0, x1, z1 (m), speed (m/s), phase (m fra begynnelsen ved t = 0) } → [x, z]. */
export function beltPoint({ x0, z0, x1, z1, speed = 0.5, phase = 0 }, t) {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const pos = (((phase + t * speed) % length) + length) % length;
  const u = pos / length;
  return [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u];
}

/** Dreier en del om et nav y meter over bunnen av gjenstanden, om aksen forover (z): vingene på mølla. */
export function turnWheel(mesh, { y, speed }, dt) {
  const a = mesh.rotation.z + speed * dt;
  mesh.rotation.z = a;
  mesh.position.set(Math.sin(a) * y, y - Math.cos(a) * y, 0);
}

/** Oppdaterer ett animert utsikts-objekt i 3D-scenen ved tiden t (sekunder). */
export function updateVistaItem(item, o, level, t) {
  const v = o.vista;
  if (!v || !item || o.gone) return;
  const amp = roomSwell(level);
  const scale = roomScale(level);
  const wild = roomWild(level);
  const shadow = item.userData.shadow;

  if (v.kind === 'belt') {
    const [x, z] = beltPoint(v, t);
    item.position.x = x;
    item.position.z = z;
    if (shadow) shadow.visible = false; // den hører til der esken ble lagt
    return;
  }

  if (v.kind === 'sail') {
    const dx = v.x1 - v.x0;
    const dz = v.z1 - v.z0;
    const dist = Math.max(0.5, Math.hypot(dx, dz));
    const dur = dist / (v.speed ?? 1.8);
    const pause = v.pause ?? 5;
    const cycle = dur + pause;
    const local = (t + (v.phase ?? 0)) % cycle;
    const visible = local <= dur;
    item.visible = visible;
    if (shadow) shadow.visible = false; // båt i vann trenger ikke flat gulvskygge
    if (!visible) return;
    const u = local / dur;
    const x = v.x0 + dx * u;
    const z = v.z0 + dz * u;
    const yaw = Math.atan2(dx, dz) + (v.yawOffset ?? 0);
    const lift = amp > 0 ? amp * swellAt(x, z, t, scale, wild) : 0;
    const baseY = v.baseY ?? (WATER_SURFACE - 0.14);
    item.position.set(x, baseY + lift, z);
    if (amp > 0) {
      const [gx, gz] = swellSlope(x, z, t, scale, wild);
      const [pitch, roll] = waveTilt([gx * amp, gz * amp], yaw);
      item.rotation.set(pitch * 1.15, yaw, roll * 1.15, 'YXZ');
    } else {
      item.rotation.set(0, yaw, 0, 'YXZ');
    }
    return;
  }

  if (v.kind === 'patrol') {
    const dx = v.x1 - v.x0;
    const dz = v.z1 - v.z0;
    const dist = Math.max(0.5, Math.hypot(dx, dz));
    const walk = dist / (v.speed ?? 0.9);
    const pause = v.pause ?? 2.4;
    const half = walk + pause;
    const local = (t + (v.phase ?? 0)) % (half * 2);
    const forward = local < half;
    const sub = forward ? local : local - half;
    const u = sub >= walk ? (forward ? 1 : 0) : (forward ? sub / walk : 1 - sub / walk);
    const x = v.x0 + dx * u;
    const z = v.z0 + dz * u;
    const baseY = v.baseY ?? item.position.y;
    // Svak stegvugge når den går, stille i pausen.
    const moving = sub < walk;
    const yaw = moving ? Math.atan2(forward ? dx : -dx, forward ? dz : -dz) : (v.pauseYaw ?? Math.atan2(-dz, dx));
    item.position.set(x, baseY + (moving ? Math.abs(Math.sin(t * 4.2)) * 0.03 : 0), z);
    item.rotation.set(0, yaw, 0, 'YXZ');
    if (shadow) shadow.position.set(x, baseY + 0.004, z);
    return;
  }

  if (v.kind === 'circle') {
    const ang = t * (v.speed ?? 0.28) + (v.phase ?? 0);
    const x = v.cx + Math.cos(ang) * v.r;
    const z = v.cz + Math.sin(ang) * v.r;
    const yaw = -ang;
    const lift = v.water && amp > 0 ? amp * swellAt(x, z, t, scale, wild) : 0;
    const baseY = v.baseY ?? (v.water ? WATER_SURFACE : item.position.y);
    item.position.set(x, baseY + lift, z);
    if (v.water && amp > 0) {
      const [gx, gz] = swellSlope(x, z, t, scale, wild);
      const [pitch, roll] = waveTilt([gx * amp, gz * amp], yaw);
      item.rotation.set(pitch, yaw, roll, 'YXZ');
    } else {
      item.rotation.set(0, yaw, 0, 'YXZ');
    }
    if (shadow) shadow.position.set(x, baseY + 0.004, z);
    return;
  }

  if (v.kind === 'bob') {
    const x = item.position.x;
    const z = item.position.z;
    const lift = amp > 0 ? amp * swellAt(x, z, t, scale, wild) : Math.sin(t * (v.speed ?? 1.6) + (v.phase ?? 0)) * (v.amp ?? 0.06);
    const baseY = v.baseY ?? WATER_SURFACE;
    item.position.y = baseY + lift;
    if (amp > 0) {
      const [gx, gz] = swellSlope(x, z, t, scale, wild);
      const [pitch, roll] = waveTilt([gx * amp, gz * amp], item.rotation.y);
      item.rotation.set(pitch, item.rotation.y, roll, 'YXZ');
    }
  }
}
