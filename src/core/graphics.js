// Grafikkinnstillingene (ui/settings-dialog.js) gjort om til det visningen bruker: kantutjevning, teksturskarphet,
// lysdetaljer (lyskart), filmkorn og av/på for lysstråler, struktur, fargebehandling og slitasje. Effects: Reduced er fortsatt den raske snarveien: uten
// glød, og «Auto» betyr da ingen kantutjevning og ingen struktur. Ren logikk.

export const ANTIALIAS = [
  ['auto', 'Auto – follows Effects'],
  ['off', 'Off (fastest)'],
  ['msaa', 'MSAA ×4 – smooth edges'],
  ['smaa', 'MSAA ×4 + SMAA – also thin lines and shine (heaviest)'],
  ['taa', 'TAA – steadiest picture, a little softer (test)'],
];

export const LIGHTING = [
  ['standard', 'Standard'],
  ['detailed', 'Detailed – sharper light and shadows (worked out in the background)'],
];

/** Filmkornet over bildet i gåmodus (view3d/look.js): valget og styrken. Eldre innstillinger var av/på (true = Normal). */
export const GRAIN = [
  ['off', 'Off'],
  ['light', 'Light'],
  ['normal', 'Normal (default)'],
  ['strong', 'Strong – old VHS tape'],
];
const GRAIN_AMOUNT = { off: 0, light: 0.025, normal: 0.055, strong: 0.1 };

/** Hvor sterkt kornet er (0 = av). */
export const grainAmount = (value) => GRAIN_AMOUNT[value === true ? 'normal' : value === false ? 'off' : value] ?? GRAIN_AMOUNT.normal;

export const TEXTURE_FILTER = [
  [4, 'Standard'],
  [8, 'High (default)'],
  [16, 'Ultra – sharpest floors at a distance'],
];

/** Sikteprikken midt i blikket i gåmodus (view3d/hud.js): auto vises bare når man sikter på noe man kan bruke. */
export const CROSSHAIR = [
  ['auto', 'When aiming at something (default)'],
  ['on', 'Always on'],
  ['off', 'Off'],
];

/** Forhåndsvalg for grafikk (ui/settings-dialog.js): setter oppløsning, effekter, lys og vann samlet. */
export const GRAPHICS_PRESETS = Object.freeze([
  ['fast', 'Fast – laptops & Steam Deck', Object.freeze({
    renderScale: 0.75, effects: 'reduced', antialiasing: 'off', textureFilter: 4, lighting: 'standard',
    lightShafts: false, lampHalos: false, surfaceDetail: false, ambientOcclusion: false, zoneReflections: false,
    volumetricSun: false, volumetricClouds: false, autoExposure: false, colorGrading: true, wear: false,
    waterReflections: false, waterDetail: false, waterRealism: false,
  })],
  ['balanced', 'Balanced (default)', Object.freeze({
    renderScale: 1, effects: 'full', antialiasing: 'auto', textureFilter: 8, lighting: 'standard',
    lightShafts: true, lampHalos: true, surfaceDetail: true, ambientOcclusion: true, zoneReflections: false,
    volumetricSun: true, volumetricClouds: true, autoExposure: true, colorGrading: true, wear: true,
    waterReflections: true, waterDetail: false, waterRealism: false,
  })],
  ['high', 'High – detailed lighting & water', Object.freeze({
    renderScale: 1, effects: 'full', antialiasing: 'msaa', textureFilter: 8, lighting: 'detailed',
    lightShafts: true, lampHalos: true, surfaceDetail: true, ambientOcclusion: true, zoneReflections: true,
    volumetricSun: true, volumetricClouds: true, autoExposure: true, colorGrading: true, wear: true,
    waterReflections: true, waterDetail: true, waterRealism: false,
  })],
  ['ultra', 'Ultra – SMAA, detailed lighting & realistic water', Object.freeze({
    renderScale: 1, effects: 'full', antialiasing: 'smaa', textureFilter: 16, lighting: 'detailed',
    lightShafts: true, lampHalos: true, surfaceDetail: true, ambientOcclusion: true, zoneReflections: true,
    volumetricSun: true, volumetricClouds: true, autoExposure: true, colorGrading: true, wear: true,
    waterReflections: true, waterDetail: true, waterRealism: true,
  })],
]);

export const PRESET_CHOICES = Object.freeze([...GRAPHICS_PRESETS.map(([id, label]) => [id, label]), ['custom', 'Custom']]);

/** Hvilket forhåndsvalg innstillingene svarer til, eller 'custom'. */
export function graphicsPreset(settings) {
  for (const [id, , values] of GRAPHICS_PRESETS) {
    if (Object.entries(values).every(([k, v]) => settings[k] === v)) return id;
  }
  return 'custom';
}

/** Innstillingene som tilhører et forhåndsvalg (tomt objekt for 'custom' eller ukjent id). */
export function presetPatch(id) {
  const hit = GRAPHICS_PRESETS.find(([key]) => key === id);
  return hit ? { ...hit[2] } : {};
}

/** Hvor tett gresset og blomstene i landskapet står (world/meadow-grass.js): færre med Effects: Reduced. */
export const grassDensity = (settings) => (settings.effects === 'reduced' ? 0.45 : 1);

/**
 * @param settings innstillingene (core/storage.js)
 * @param maxAnisotropy det skjermkortet klarer
 * @returns {{ bloom, msaa, smaa, taa, anisotropy, detail, ao, grading, wear, shafts, lightmaps, realWater, grain, curve }}
 */
export function graphicsOptions(settings, maxAnisotropy = 16) {
  const full = settings.effects !== 'reduced';
  const aa = settings.antialiasing ?? 'auto';
  const msaa = aa === 'auto' ? full : aa === 'msaa' || aa === 'smaa'; // TAA (view3d/taa-pass.js) tar kantene selv
  const filter = Number(settings.textureFilter) || 8;
  return {
    bloom: full,
    msaa,
    smaa: aa === 'smaa',
    taa: aa === 'taa',
    anisotropy: Math.max(1, Math.min(filter, maxAnisotropy)),
    detail: full && settings.surfaceDetail !== false,
    ao: full && settings.ambientOcclusion !== false, // kontaktskyggen (view3d/ao-pass.js)
    sunbeams: full && settings.volumetricSun !== false, // volumetriske solstråler (view3d/sunbeams-pass.js)
    clouds: settings.volumetricClouds !== false, // bakte volumetriske skyer (world/cloud-baker.js)
    probes: full && settings.zoneReflections === true, // boksprojisert sone-refleksjon (view3d/zone-probe.js)
    lampHalos: full && settings.lampHalos !== false, // myke lyskjegler rundt innendørs taklamper (world/lamp-halos.js)
    autoExposure: settings.autoExposure !== false, // kamera-/øye-tilpasning (view3d/auto-exposure.js)
    grading: settings.colorGrading !== false,
    wear: settings.wear !== false,
    shafts: settings.lightShafts !== false,
    lightmaps: settings.lighting === 'detailed', // lyskart (world/lightmapper.js)
    realWater: settings.waterRealism === true && settings.waterReflections !== false, // world/water/realism.js
    grain: grainAmount(settings.grain), // filmkornet (view3d/look.js)
    curve: settings.toneCurve === 'film' ? 'film' : 'neutral', // tonekurven i sluttpasset (core/tone-curve.js)
  };
}
