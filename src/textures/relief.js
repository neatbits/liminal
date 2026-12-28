// Høydekart for strukturen i flatene (world/relief.js): laget av selve teksturen, så fugene mellom flisene, luven i
// teppet og rutenettet i himlingen blir lavere enn resten. Lysstyrken i teksturen er høyden, jevnet ut og strukket
// til hele området. RELIEF sier hvor mye struktur hver tekstur får (0 = ingen: skilt, dører, glatt maling); variantene
// (core/looks.js) har samme navn med en endelse, så de slås opp på begynnelsen av navnet.

export const RELIEF = {
  wallpaperYellow: 0.3, carpetDamp: 0.82, ceilingTiles: 1, levelZeroCeiling: 1, // tettvevd Berber-løkketeppe i Level 0
  poolTiles: 1, officeWall: 0.45, officeCarpet: 0.8, tileWallWhite: 1, tileFloorGrey: 1,
  concreteWall: 0.7, concreteFloor: 0.7, garagePaint: 0.55, concretePink: 0.7,
  hotelCarpet: 0.7, hotelWallpaper: 0.4, hotelWood: 0.6, hotelCeiling: 0.75, plaster: 0.45,
  carpetClean: 0.7, paintBeige: 0.38, basementCeiling: 0.78, foamMat: 1, playWall: 0.3, playStripe: 0.55,
  mallFloor: 0.8, mallWall: 0.45, mallStone: 0.75, mallCeiling: 0.9, mallFascia: 0.85, mallMosaic: 0.8, fountainStone: 0.8, shopCarpet: 0.7,
  schoolFloor: 0.7, blockWall: 1, schoolPaint: 0.85, lockers: 0.75, wardFloor: 0.65, wardMint: 0.55,
  airportCarpet: 0.7, airportWall: 0.3, airportCeiling: 0.9,
  retailFloor: 0.8, courtFloor: 0.5, electronicsFloor: 0.7, cafeFloor: 0.8, cafeTiles: 1, arcadeCarpet: 0.6,
  cafeWall: 0.4, perfumeCarpet: 0.6, perfumeWall: 0.2, perfumePanel: 0.7, departmentFloor: 0.25, departmentWall: 0.3, departmentPanel: 0.7,
  sweetsFloor: 0.3, sweetsWall: 0.1, sweetsPanel: 0.9, toyCarpet: 0.4, toyWall: 0.1, toyPanel: 0.2, tailorFloor: 0.6, tailorWall: 0.15,
  recordFloor: 0.45, recordWall: 0.2, recordPanel: 0.85, jewelFloor: 0.35, jewelWall: 0.15, jewelPanel: 0.75,
  sand: 0.7, // ribbene i dynene
  asphalt: 0.6, snow: 0.72, atriumStone: 0.6, libraryCarpet: 0.5, libraryWall: 0.48, libraryCeiling: 0.88, bookWall: 0.9,
  meadowGrass: 0.8, meadowGravel: 1, sidingWhite: 0.7, roofShingles: 0.9, floorboards: 0.5, wallpaperHome: 0.2,
  liftFloor: 0.9, // heisens gummiknotter; stålet er glatt (børstet, ingen struktur)
  subwayTile: 0.9, subwayStripe: 0.9, subwayPlatform: 0.5, arcadeCeiling: 0.6,
  marketFloor: 0.6, marketWall: 0.25, mossStone: 0.85, conservatoryWall: 0.45, cinemaCarpet: 0.65, cinemaWall: 0.7,
};

const MIN_SPAN = 70; // av 255: lysforskjellen som minst trengs for full høyde

// Blanke, glaserte fliser (også variantene): flaten på flisene er glatt, bare fugene er lavere – ellers blir den svake
// støyen i fargen til små humper over hele flisen.
const GLAZED = ['poolTiles', 'subwayTile', 'subwayStripe', 'foamMat'];
const PLATEAU = [0.2, 0.5]; // høyden under dette er fuge; over er flisflaten flat

/** Hvor mye struktur teksturen får (0 = ingen). */
export function reliefStrength(key) {
  let best = '';
  for (const k of Object.keys(RELIEF)) if (key?.startsWith(k) && k.length > best.length) best = k;
  return best ? RELIEF[best] : 0;
}

/** Om teksturen er glaserte fliser (flat flisflate i høydekartet). */
export function isGlazed(key) {
  return GLAZED.some((k) => key?.startsWith(k));
}

/**
 * Høyden (0–255) av lysstyrken i bildedataene (RGBA, w × h, gjentas i begge retninger): jevnet ut med naboene og strukket
 * mellom 2. og 98. persentil (høyst MIN_SPAN per full høyde). glazed: flisflaten blir flat (PLATEAU). Ren logikk.
 */
export function heightField(data, w, h, { glazed = false } = {}) {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
  const soft = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = lum[y * w + x] * 4;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s += lum[((y + dy + h) % h) * w + ((x + dx + w) % w)];
      soft[y * w + x] = s / 8;
    }
  }
  // Persentilene fra et histogram (raskere enn å sortere en million tall midt i spillet).
  const bins = new Uint32Array(256);
  for (let i = 0; i < w * h; i++) bins[Math.min(255, Math.max(0, Math.floor(soft[i])))]++;
  const at = (share) => {
    let n = 0;
    for (let b = 0; b < 256; b++) if ((n += bins[b]) >= share * w * h) return b;
    return 255;
  };
  const [lo, hi] = [at(0.02), at(0.98) + 1];
  // Strukket rundt midten, men aldri mer enn at et spenn på MIN_SPAN fyller høyden: et svakt mønster (puss, maling) blir
  // ikke dypt ru, et sterkt (fuger, rutenett) får full høyde.
  const span = Math.max(hi - lo, MIN_SPAN);
  const mid = (lo + hi) / 2;
  const out = new Uint8Array(w * h);
  const [p0, p1] = PLATEAU;
  for (let i = 0; i < w * h; i++) {
    let v = Math.min(1, Math.max(0, 0.5 + (soft[i] - mid) / span));
    if (glazed) {
      const t = Math.min(1, Math.max(0, (v - p0) / (p1 - p0)));
      v = t * t * (3 - 2 * t); // myk kant ned i fugen
    }
    out[i] = Math.round(255 * v);
  }
  return out;
}

/** Høydekartet som canvas (grått), samme størrelse som teksturen. */
export function reliefCanvas(source, options) {
  const { width: w, height: h } = source;
  const img = source.getContext('2d').getImageData(0, 0, w, h);
  const height = heightField(img.data, w, h, options);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = height[i];
    out.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}
