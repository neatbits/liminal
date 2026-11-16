// Rytmen i de hundre nivåene i Noclip: størrelse og tetthet per nivå, så de ikke alle er like store og like fulle. Noen er ett rom
// man krysser på ti sekunder, noen er enorme haller man bruker minutter på; noen er nesten tomme, andre stappfulle. Ingen like etter
// hverandre, og etter en enorm hall kommer en pustepause (lite eller vanlig). De fem første er rolige (vanlige). Fast for alle
// (eget frø), som resten av planen (gen/noclip-levels.js); gen/zones.js zoneLevel bruker den. Ren logikk.
import { mulberry32 } from '../core/rng.js';

export const RHYTHM = {
  SIZE: { small: 0.6, medium: 1, large: 1.35, huge: 1.75 }, // ganges med områdenes vanlige skala (gen/zones.js SEAM.SCALE)
  MIN: { small: [30, 22] }, // ruter: de små får gå under områdenes vanlige minstemål (gangene inn og ut tar 16 i bredden)
  DENSITY: { sparse: 0.4, normal: 1, dense: 1.7 }, // ganges med variantens tetthet (gen/variants.js)
  CALM: 5, // de første nivåene er vanlige
  SEED: 0x2717,
};

// Per blokk på ti nivåer: så mange av hver (størrelse og tetthet trekkes hver for seg).
const SIZE_BAG = ['small', 'small', 'medium', 'medium', 'medium', 'medium', 'large', 'large', 'huge', 'medium'];
const DENSITY_BAG = ['sparse', 'sparse', 'sparse', 'normal', 'normal', 'normal', 'normal', 'dense', 'dense', 'dense'];

function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Passer størrelsen etter de forrige? Ikke to små eller to store/enorme på rad, og etter en enorm hall en pustepause. */
function sizeFits(size, prev) {
  const last = prev.at(-1);
  if (size === 'small' && last === 'small') return false;
  if ((size === 'huge' || size === 'large') && (last === 'huge' || last === 'large')) return false;
  if (size === 'medium' && last === 'medium' && prev.at(-2) === 'medium') return false;
  return true;
}

/** Den samme tettheten to ganger på rad går bra (unntatt stappfullt); en enorm hall er aldri stappfull (den tar tid å bygge). */
const densityFits = (density, size, prev) => !(density === 'dense' && (prev.at(-1) === 'dense' || size === 'huge'));

/** Planen for nivåene 1 … n: [{ size, density }]. */
export function planRhythm(n, seed = RHYTHM.SEED) {
  const rand = mulberry32(seed);
  const sizes = Array(RHYTHM.CALM).fill('medium');
  const densities = Array(RHYTHM.CALM).fill('normal');
  while (sizes.length < n) {
    // En blokk om gangen: trekk til den passer etter det som kom før (prøv på nytt med en ny rekkefølge ellers).
    for (let attempt = 0; ; attempt++) {
      const block = shuffled(SIZE_BAG, rand);
      const ok = block.every((size, k) => sizeFits(size, [...sizes, ...block.slice(0, k)]));
      if (ok || attempt > 200) {
        sizes.push(...block);
        break;
      }
    }
  }
  sizes.length = n;
  let bag = [];
  for (let i = RHYTHM.CALM; i < n; i++) {
    if (!bag.length) bag = shuffled(DENSITY_BAG, rand);
    const k = bag.findIndex((d) => densityFits(d, sizes[i], densities));
    densities.push(k < 0 ? 'normal' : bag.splice(k, 1)[0]);
  }
  return sizes.map((size, i) => ({ size, density: densities[i] }));
}
