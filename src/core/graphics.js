// Grafikkinnstillingene (ui/settings-dialog.js) gjort om til det visningen bruker: kantutjevning, teksturskarphet,
// lysdetaljer (lyskart) og av/på for lysstråler, struktur, fargebehandling og slitasje. Effects: Reduced er fortsatt den raske snarveien: uten
// glød, og «Auto» betyr da ingen kantutjevning og ingen struktur. Ren logikk.

export const ANTIALIAS = [
  ['auto', 'Auto – follows Effects'],
  ['off', 'Off (fastest)'],
  ['msaa', 'MSAA ×4 – smooth edges'],
  ['smaa', 'MSAA ×4 + SMAA – also thin lines and shine (heaviest)'],
];

export const LIGHTING = [
  ['standard', 'Standard'],
  ['detailed', 'Detailed – sharper light and shadows (worked out in the background)'],
];

export const TEXTURE_FILTER = [
  [4, 'Standard'],
  [8, 'High (default)'],
  [16, 'Ultra – sharpest floors at a distance'],
];

/**
 * @param settings innstillingene (core/storage.js)
 * @param maxAnisotropy det skjermkortet klarer
 * @returns {{ bloom, msaa, smaa, anisotropy, detail, grading, wear, shafts, lightmaps, realWater }}
 */
export function graphicsOptions(settings, maxAnisotropy = 16) {
  const full = settings.effects !== 'reduced';
  const aa = settings.antialiasing ?? 'auto';
  const msaa = aa === 'auto' ? full : aa === 'msaa' || aa === 'smaa';
  const filter = Number(settings.textureFilter) || 8;
  return {
    bloom: full,
    msaa,
    smaa: aa === 'smaa',
    anisotropy: Math.max(1, Math.min(filter, maxAnisotropy)),
    detail: full && settings.surfaceDetail !== false,
    grading: settings.colorGrading !== false,
    wear: settings.wear !== false,
    shafts: settings.lightShafts !== false,
    lightmaps: settings.lighting === 'detailed', // lyskart (world/lightmapper.js)
    realWater: settings.waterRealism === true && settings.waterReflections !== false, // world/water/realism.js
  };
}
