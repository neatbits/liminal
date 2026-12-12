// Hva enkelte ender i Pool Day gjør annerledes (world/duck-loop.js _float spør steer): personlighetene til noen av sortene (core/pool-ducks.js
// TRAITS – én gjemmer seg under sklien, én svømmer mot strømmen, én følger etter den som svømmer; den som bare kommer fram om natten, er
// borte om dagen: d.away, satt av view3d/pool-day.js) og andemøtet en sjelden natt (core/pool-wonders.js meetingAt): endene i det øvre
// bassenget legger seg i en ring, helt stille, og ser inn mot midten. Ren logikk.

export const TRAIT_PULL = Object.freeze({ HIDE: 4, AGAINST: 0.8, FOLLOW: 4, KEEP: 0.7, MEET: 3 });

/**
 * Hvor anda d i bassenget p styrer: { to: [x, z], sign (1: mot, −1: bort fra), strength (ganger trekket), capture (kan sklien/båndet ta
 * den), calm (ganger vandringen og strømmønsteret), keep (står igjen så nær), face ([x, z] den snur seg mot når den ligger stille) }.
 */
export function steer(loop, d, p) {
  const slot = loop.meeting && d.state === 'upper' && !d.boat ? loop.ring?.get(d.i) : null;
  if (slot) return { to: slot, sign: 1, strength: TRAIT_PULL.MEET, capture: false, calm: 0.1, face: loop.meeting.centre };
  const trait = d.boat ? null : loop.traits?.[d.i];
  if (trait === 'hide' && d.state === 'lower' && loop.hide) return { to: loop.hide, sign: 1, strength: TRAIT_PULL.HIDE, capture: false, calm: 0.5 };
  if (trait === 'against') return { to: p.to, sign: -1, strength: TRAIT_PULL.AGAINST, capture: false, calm: 1 };
  if (trait === 'follow' && loop.player?.pool === d.state) {
    return { to: loop.player.at, sign: 1, strength: TRAIT_PULL.FOLLOW, capture: false, calm: 0.6, keep: TRAIT_PULL.KEEP };
  }
  return { to: p.to, sign: 1, strength: 1, capture: true, calm: 1 };
}

/**
 * Ringen i møtet: plassen til hver and i det øvre bassenget (Map i → [x, z]), jevnt rundt midten i rekkefølge, så stor som det trengs (men
 * innenfor bassenget). basin: { x0, z0, x1, z1 } (ruter).
 */
export function ringSlots(ducks, basin) {
  const here = ducks.filter((d) => d.state === 'upper' && !d.boat && !d.away).sort((a, b) => a.i - b.i);
  const [cx, cz] = [(basin.x0 + basin.x1 + 1) / 2, (basin.z0 + basin.z1 + 1) / 2];
  const most = Math.min(basin.x1 + 1 - basin.x0, basin.z1 + 1 - basin.z0) / 2 - 0.5;
  const r = Math.min(most, Math.max(0.7, (here.length * 0.34) / (2 * Math.PI)));
  return new Map(here.map((d, k) => {
    const a = (k / Math.max(1, here.length)) * Math.PI * 2;
    return [d.i, [cx + Math.cos(a) * r, cz + Math.sin(a) * r]];
  }));
}
