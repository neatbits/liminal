// Innflygingen til rullebanen i flyturen (gen/flight.js: flight.landing, flight.glide): hvor flyet er i forhold til banen og glidebanen,
// hva de fire lysene ved terskelen viser (to hvite og to røde: riktig høyde; flere hvite: for høyt, flere røde: for lavt – world/
// flight-lights.js), og en mild hjelp med retningen: i trakten bak terskelen trekkes siktet mot midtlinjen, og på banen holdes flyet
// rett. Man kan alltid sikte seg ut av trakten igjen (en ny runde). Banen går langs z, og man lander nordover (mot −z). Ren logikk.
import { MICROLIGHT } from './microlight.js';

export const APPROACH = Object.freeze({
  REACH: 300, // m før terskelen: så langt ut går trakten
  FUNNEL: 0.3, // trakten blir så mye bredere per meter ut
  WIDE: 12, // m til hver side ved terskelen
  HEAD: 0.75, // rad: så skjevt man kan komme og fortsatt få hjelp
  AHEAD: 40, // m: punktet på midtlinjen hjelpen sikter mot
  PULL: 0.65, // hvor mye av siktet hjelpen tar nærmest banen
  PAPI: [3.5, 4.5, 5.5, 6.5], // grader: lysene ved terskelen, fra ytterst – hvitt over vinkelen, rødt under
  PAPI_AT: 10, // m inn på banen fra terskelen: der lysene står (og vinkelen måles fra)
});

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Banen: { x (midtlinjen), start (terskelen, z), end (enden mot salen, z), half (halve bredden), y (gulvet), glide } fra flight. */
export function runwayOf(flight) {
  const [x0, z0, x1, z1] = flight.landing;
  return { x: (x0 + x1 + 1) / 2, start: z1 + 1, end: z0, half: (x1 - x0 + 1) / 2, y: flight.floor, glide: flight.glide ?? 0.0875 };
}

/**
 * Der flyet er: { d (m før terskelen), off (m til siden av midtlinjen), h (hjulene over banen), err (m over glidebanen), angle (grader
 * opp fra lysene ved terskelen), head (rad skjevt mot banen), funnel (i trakten), onRunway (over banen) }.
 */
export function approachState(p, rw) {
  const A = APPROACH;
  const d = p.z - rw.start;
  const off = p.x - rw.x;
  const h = p.y - MICROLIGHT.WHEEL - rw.y;
  const head = wrap(p.yaw);
  const onRunway = Math.abs(off) < rw.half && p.z > rw.end && p.z < rw.start;
  const funnel = d > -A.PAPI_AT && d < A.REACH && Math.abs(off) < A.WIDE + Math.max(0, d) * A.FUNNEL && Math.abs(head) < A.HEAD;
  const angle = (Math.atan2(h, Math.max(1, d + A.PAPI_AT)) * 180) / Math.PI;
  return { d, off, h, err: h - Math.max(0, d) * rw.glide, angle, head, funnel, onRunway };
}

/** De fire lysene ved terskelen, fra ytterst: true = hvitt (flyet er over vinkelen til lyset), false = rødt. */
export function papiLights(angle) {
  return APPROACH.PAPI.map((a) => angle > a);
}

/** Vinkelen a ført t (0–1) av veien mot b, den korteste veien rundt. */
const blend = (a, b, t) => a + wrap(b - a) * t;

/**
 * Hjelpen med retningen: endrer ctl.aimYaw (world/microlight.js) i trakten og på banen. Returnerer approachState. I trakten øker
 * hjelpen jo nærmere terskelen man er; på banen i fart holdes nesen mot et punkt på midtlinjen litt fram.
 */
export function steerAssist(p, ctl, rw) {
  const A = APPROACH;
  const s = approachState(p, rw);
  const aim = ctl.aimYaw ?? p.yaw;
  const toward = (ahead) => Math.atan2(-(rw.x - p.x), ahead); // fram = (−sin yaw, −cos yaw): mot −z er cos > 0
  if (p.ground) {
    if (s.onRunway && p.v > 1.5) ctl.aimYaw = blend(aim, toward(20), 0.85);
  } else if (s.funnel || s.onRunway) {
    const near = 1 - Math.max(0, s.d) / A.REACH;
    ctl.aimYaw = blend(aim, toward(A.AHEAD), A.PULL * Math.sqrt(near));
  }
  return s;
}
