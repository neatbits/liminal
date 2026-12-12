// Det man har tegnet i duggen i Pool Day (view3d/pool-fog.js), husket til neste gang (core/pool-keep.js fog): strekene står svakt igjen i
// duggen neste besøk, og en gang iblant står det noe under, skrevet fra utsiden av glasset. Ren logikk.

/** Høyst så mange punkter til sammen (de eldste strekene går først), og sjansen for et svar et besøk der det er noe å svare på. */
export const FOG_TRAIL = Object.freeze({ MAX_POINTS: 1500, REPLY: 0.3, REPLIES: ['hi', 'hello', 'hi :)', 'hello in there', 'is it warm in there?', 'nice'] });

/** Strekene fra rekordene, rettet opp: [{ pane (0 nord, 1 øst), pts: [u, v, …] i hele piksler }]. */
export function readFogTrail(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s) => (s?.pane === 0 || s?.pane === 1) && Array.isArray(s.pts) && s.pts.length >= 2)
    .map((s) => ({ pane: s.pane, pts: s.pts.slice(0, s.pts.length - (s.pts.length % 2)).map((v) => Math.max(0, Math.round(Number(v) || 0))) }));
}

/** Strekene med nye lagt til, og de eldste borte når det blir for mange punkter. */
export function withStrokes(trail, strokes) {
  const all = [...trail, ...readFogTrail(strokes)];
  let points = all.reduce((n, s) => n + s.pts.length / 2, 0);
  while (points > FOG_TRAIL.MAX_POINTS && all.length > 1) points -= all.shift().pts.length / 2;
  return all;
}

const hash = (n) => {
  const s = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Svaret dette besøket (visit: hvor mange besøk det har vært), eller null: { pane, u, v, text } – midt under den siste streken. Bare når
 * det er noe å svare på.
 */
export function replyFor(trail, visit) {
  const last = trail[trail.length - 1];
  if (!last || hash(visit) >= FOG_TRAIL.REPLY) return null;
  const us = last.pts.filter((_, k) => k % 2 === 0), vs = last.pts.filter((_, k) => k % 2 === 1);
  const text = FOG_TRAIL.REPLIES[Math.floor(hash(visit + 0.5) * FOG_TRAIL.REPLIES.length)];
  return { pane: last.pane, u: (Math.min(...us) + Math.max(...us)) / 2, v: Math.max(...vs) + 40, text };
}
