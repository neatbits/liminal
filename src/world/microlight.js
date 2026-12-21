// Mikroflyet i Noclip 39 (gen/flight.js): hvordan det ruller på taket, letter, flyr og lander, og når det går galt. Enkelt og
// tilgivende, men med vekt: farten bestemmes av gassen, motstanden og om man stiger; under steilefarten mister vingen grepet og nesen
// faller. Man styrer med blikket (musa: aim) – flyet svinger og stiger mot der man ser, krenger inn i svingene og retter seg opp
// igjen – og A/D gir litt ekstra sving. W/S skrur gassen opp og ned (den blir stående). Flyet treffer noe (en vegg, en blokk, en
// gangbro, taket i hallen), lander for hardt, i vannet eller noe annet sted enn på et gulv i nivået (et tak i byen, gatene): det går galt
// (view3d/microlight.js starter nivået på nytt). Nær et gulv er flyet tilgivende: luftputen under vingen tar av synkefarten (FLARE),
// nesen holdes oppe og vingene rettes ut, og kommer man litt for lavt inn mot kanten, løftes hjulene opp på den (LIP).
// Retningen: som gåeren, fram = (−sin yaw · cos pitch, sin pitch, −cos yaw · cos pitch). Ren logikk.

export const MICROLIGHT = Object.freeze({
  WHEEL: 0.55, // m: fra hjulene opp til setet (flyets origo)
  STALL: 5, // m/s: under dette bærer ikke vingen
  ROTATE: 6, // m/s: så fort må det gå for å lette
  THRUST: 3.4, // m/s² med full gass
  DRAG: 0.0145, // a = DRAG · v²: toppfarten blir √(THRUST / DRAG) ≈ 15 m/s
  CLIMB: 0.6, // så mye av tyngden som bremser når nesen peker opp (og gir fart nedover)
  ROLL: 0.35, // m/s²: rullemotstanden på taket
  BRAKE: 2.6, // m/s² uten gass på taket
  G: 9.81,
  TURN: 0.85, // rad/s: krappeste sving i god fart
  RUDDER: 0.45, // rad/s: det A/D legger til
  STEER: 1.6, // hvor raskt svingen følger blikket (rad/s per rad)
  TAXI: 0.9, // rad/s: svingen på bakken
  PITCH: [-0.55, 0.42], // rad: nesen ned og opp
  PITCH_RATE: 0.9, // rad/s
  BANK: 0.75, // krengning per rad/s sving
  BANK_RATE: 2.5, // per sekund: så fort krengningen følger
  SINK: 4.5, // m/s: synkefart helt uten fart
  THROTTLE: 0.6, // per sekund med W eller S holdt
  LAND: { VY: 3.2, ROLL: 0.5, PITCH: -0.42 }, // det hardeste man lander med: synkefart (m/s), krengning og nese ned (rad)
  FLARE: 3.5, // m over et gulv: luftputen begynner
  SOFT: 0.9, // m/s: synkefarten luftputen tar ned til helt nede (med fart nok til at vingen bærer)
  SETTLE: 0.6, // m/s: så fort flyet minst setter seg helt nede, så det ikke svever bortover banen
  LIP: 0.9, // m: så mye for lavt inn mot kanten av et gulv løftes hjulene opp på den
});

/**
 * Punktene på flyet som kan treffe noe (lokalt: x til høyre, y opp, z bakover – nesen mot −z): nesen, propellen bak, halen, vingetuppene
 * og vingen over setet.
 */
export const HULL = Object.freeze([[0, 0.1, -1.9], [0, 0.5, 1.4], [0, 0.7, 2.5], [-3.5, 1.7, -0.1], [3.5, 1.7, -0.1], [0, 2.0, 0], [-1.8, 1.8, -0.1], [1.8, 1.8, -0.1]]);

/** Et nytt fly der det står: { x, z, yaw } fra nivået, på bakken i høyden ground (m). */
export function newPlane({ x, z, yaw }, ground = 0) {
  return { x, y: ground + MICROLIGHT.WHEEL, z, yaw, pitch: 0, roll: 0, v: 0, vy: 0, throttle: 0, ground: true };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v, target, step) => v + clamp(target - v, -step, step);

/** Et punkt [x, y, z] på flyet (lokalt, se HULL) i verden, med krengning, stigning og retning (rotation 'YXZ' i three.js). */
export function toWorld(p, [lx, ly, lz]) {
  const [cr, sr, cp, sp, cy, sy] = [Math.cos(p.roll), Math.sin(p.roll), Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.yaw), Math.sin(p.yaw)];
  const [x1, y1] = [lx * cr - ly * sr, lx * sr + ly * cr];
  const [y2, z2] = [y1 * cp - lz * sp, y1 * sp + lz * cp];
  return [p.x + x1 * cy + z2 * sy, p.y + y2, p.z - x1 * sy + z2 * cy];
}

/** Farten fram: gassen mot motstanden, og stigningen (i lufta). brake: S holdt nede – på bakken bremser hjulene med en gang. */
function speed(p, dt, brake) {
  const { THRUST, DRAG, CLIMB, G, ROLL, BRAKE } = MICROLIGHT;
  let a = (p.ground && brake ? 0 : p.throttle * THRUST) - DRAG * p.v * p.v;
  if (p.ground) a -= ROLL + (p.throttle < 0.05 || brake ? BRAKE : 0);
  else a -= G * CLIMB * Math.sin(p.pitch);
  p.v = Math.max(0, p.v + a * dt);
}

/**
 * Ett steg. ctl = { throttle: −1..1 (W/S), aimYaw, aimPitch (der man ser), rudder: −1..1 (A/D, positiv mot venstre) }. space: hva
 * som er rundt (world/flight-space.js): ground(x, z, y) → { y, water }, solid(x, y, z). Returnerer null, { touchdown: true } eller
 * { crash: 'hit' | 'hard' | 'water' }.
 */
export function flyPlane(p, ctl, dt, space) {
  const M = MICROLIGHT;
  p.throttle = clamp(p.throttle + (ctl.throttle ?? 0) * M.THROTTLE * dt, 0, 1);
  speed(p, dt, (ctl.throttle ?? 0) < 0);
  const off = wrap((ctl.aimYaw ?? p.yaw) - p.yaw);
  let event = null;
  if (p.ground) {
    p.yaw += clamp(off * M.STEER, -M.TAXI, M.TAXI) * Math.min(1, p.v / 2) * dt;
    [p.pitch, p.roll, p.vy] = [toward(p.pitch, 0, dt), toward(p.roll, 0, dt * 2), 0];
    p.x -= Math.sin(p.yaw) * p.v * dt;
    p.z -= Math.cos(p.yaw) * p.v * dt;
    const under = space.ground(p.x, p.z, p.y);
    if (p.v >= M.ROTATE && (ctl.aimPitch ?? 0) > 0.06) [p.ground, p.pitch] = [false, 0.12]; // lett
    else if (under.y < p.y - M.WHEEL - 0.3) p.ground = false; // utfor kanten av taket
    else p.y = under.y + M.WHEEL;
  } else {
    const lift = Math.min(1, p.v / M.STALL); // under steilefarten bærer vingen bare delvis
    const below = space.ground(p.x, p.z, p.y);
    const near = below.pad ? clamp((p.y - M.WHEEL - below.y) / M.FLARE, 0, 1) : 1; // 0 helt nede på et gulv, 1 høyt oppe
    const authority = clamp(p.v / 10, 0.3, 1);
    const rate = (clamp(off * M.STEER, -M.TURN, M.TURN) + (ctl.rudder ?? 0) * M.RUDDER) * authority;
    p.yaw += rate * dt;
    p.roll = toward(p.roll, clamp(rate * M.BANK, -0.8, 0.8) * (0.25 + 0.75 * near), M.BANK_RATE * dt);
    const want = Math.max(clamp(ctl.aimPitch ?? 0, ...M.PITCH), M.PITCH[0] * near * near); // nær gulvet: nesen opp mot vannrett
    p.pitch = toward(p.pitch, lift < 1 ? Math.min(want, -0.35 * (1 - lift)) : want, M.PITCH_RATE * dt);
    const flat = p.v * Math.cos(p.pitch);
    p.vy = p.v * Math.sin(p.pitch) * lift - (1 - lift) * M.SINK - Math.abs(p.roll) * 0.4;
    if (near < 1 && lift >= 1) { // luftputen: tar av synkefarten, men flyet setter seg (med mindre man ser opp: en ny runde)
      p.vy = Math.max(p.vy, -(M.SOFT + (M.LAND.VY - M.SOFT) * near));
      if (want <= 0.02) p.vy = Math.min(p.vy, -M.SETTLE * (1 - near));
    }
    p.x -= Math.sin(p.yaw) * flat * dt;
    p.z -= Math.cos(p.yaw) * flat * dt;
    p.y += p.vy * dt;
    const under = space.ground(p.x, p.z, p.y);
    if (p.y - M.WHEEL <= under.y) {
      if (under.water) return { crash: 'water' };
      if (!under.pad || -p.vy > M.LAND.VY || Math.abs(p.roll) > M.LAND.ROLL || p.pitch < M.LAND.PITCH) return { crash: 'hard' };
      [p.ground, p.y, p.vy] = [true, under.y + M.WHEEL, 0];
      event = { touchdown: true };
    }
  }
  return hull(p, space) ? { crash: 'hit' } : event;
}

/**
 * Treffer flyet noe? Punkter som har gått inn i et gulv i nivået høyst LIP under kanten, løfter flyet opp på det i stedet (hjulene tar
 * kanten) – så lenge det ikke synker for fort. true: det smalt.
 */
function hull(p, space) {
  const inside = HULL.map((q) => toWorld(p, q)).filter((w) => space.solid(...w));
  if (!inside.length) return false;
  const up = Math.max(...inside.map(([x, y, z]) => {
    const g = space.ground(x, z, y + MICROLIGHT.LIP);
    return g.pad && g.y > y ? g.y - y : Infinity;
  }));
  if (up > MICROLIGHT.LIP || -p.vy > MICROLIGHT.LAND.VY) return true;
  p.y += up + 0.02;
  return HULL.some((q) => space.solid(...toWorld(p, q)));
}
