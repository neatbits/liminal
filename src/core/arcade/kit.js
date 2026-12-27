// Felles for arkadespillene (index.js): målene på skjermen, det alle spill har, og små hjelpere. Ren logikk: tegningen går til en
// `pen` ({ rect, line, circle, poly, text }), som view3d/arcade-screen.js lager av et lerret.
export const W = 240;
export const H = 204;
export const TOP = 18; // linjen med poeng og liv ligger over denne

/** Det alle spill har. sfx: lydene siden sist (cabinet.js tømmer den). */
export const base = (more = {}) => ({ score: 0, lives: 3, over: false, sfx: [], t: 0, ...more });

/** Et liv mindre; safe: så lenge (s) etterpå tåler man alt. */
export function lose(s, safe = 1.5) {
  s.lives--;
  s.safe = safe;
  s.sfx.push('die');
  if (s.lives <= 0) s.over = true;
}

export function gain(s, points, sound = 'point') {
  s.score += points;
  s.sfx.push(sound);
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Er to ting (midtpunkt x, y) nærmere hverandre enn dx og dy? */
export const near = (a, b, dx, dy = dx) => Math.abs(a.x - b.x) < dx && Math.abs(a.y - b.y) < dy;

/** Blinker etter et tap: tegnes annethvert øyeblikk. */
export const shown = (s) => !(s.safe > 0) || Math.floor(s.safe * 10) % 2 === 0;
