// Vannet i grafikkinnstillingene. Ren logikk.

// Bakgrunnsbølger: 1 beholder temaets uttrykk, 0 gir stille vann mellom plask og bevegelse.
export function waveStrength(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(2, value)) : 1;
}

/** Valgene i Settings → Water. Lagres som tre av/på-verdier (waterPatch), så eldre innstillinger leses som før. */
export const WATER_QUALITY = [
  ['simple', 'Simple – no reflections (fastest)'],
  ['normal', 'Normal'],
  ['detailed', 'Detailed – sharper, finer waves'],
  ['realistic', 'Realistic – irregular waves, true refraction and caustics (heaviest)'],
];

/** Hvilket av valgene innstillingene svarer til. */
export function waterQuality(settings) {
  if (!settings.waterReflections) return 'simple';
  if (settings.waterRealism) return 'realistic';
  return settings.waterDetail ? 'detailed' : 'normal';
}

/** Innstillingene for et valg. Realistic bygger på Detailed (speil- og brytningsbildet i full oppløsning). */
export function waterPatch(choice) {
  return {
    waterReflections: choice !== 'simple',
    waterDetail: choice === 'detailed' || choice === 'realistic',
    waterRealism: choice === 'realistic',
  };
}
