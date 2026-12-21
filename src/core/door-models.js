// Dørbladene som ferdige modeller (models/door_*.glb): hvilken modell og farge hver dørstil får. Karmen er fortsatt spillets egen
// (world/doors.js) – modellene er bare bladet med sine egne håndtak, og world/door-models.js strekker bladet til åpningen.
// Ren logikk.
import { ccBy } from './object-credit.js';

/**
 * handle: siden håndtaket sitter på i modellen (+1 = +x, -1 = -x, sett forfra); bladet speilvendes så håndtaket havner ved
 * den frie kanten, borte fra hengslet. tint: modellen er grå (model.json gray) og farges av dørstilen.
 */
export const DOOR_MODELS = {
  metal: {
    label: 'Door (steel)', file: 'door_metal', handle: 1,
    ...ccBy('door door metal', 'ahmagh2e', 'https://sketchfab.com/3d-models/door-door-metal-b21ec273c1a342568ab9f9ac14291c5b', 'https://sketchfab.com/ahmagh2e', 'frame removed (the game has its own), scaled to the doorways'),
  },
  standard: {
    label: 'Door (flat)', file: 'door_standard', handle: 1,
    ...ccBy('Door with frame', 'witnessk', 'https://sketchfab.com/3d-models/door-with-frame-2f2f149f3ec44d658a02c1f924dfa449', 'https://sketchfab.com/witnessk', 'frame removed, texture made grey and tinted per setting, simplified'),
  },
  classic: {
    label: 'Door (panelled)', file: 'door_classic', handle: -1,
    ...ccBy('Door', 'hoschu', 'https://sketchfab.com/3d-models/door-adf292f437f24151918a3b16ecef52d2', 'https://sketchfab.com/hoschu', 'texture made grey and tinted per setting'),
  },
  exterior: {
    label: 'Front door', file: 'door_exterior', handle: 1,
    ...ccBy('Door', 'Arnau Rocher Alcayde', 'https://sketchfab.com/3d-models/door-d6b9b84b78ae4462a6cf021b412085fe', 'https://sketchfab.com/ArnauRocherAlcayde', 'frame removed, recoloured'),
  },
};

/** Dørstilens blad (teksturen, core/themes*.js door.leaf) → modell og farge. Stiler som ikke står her, beholder det bygde bladet. */
export const LEAF_MODELS = {
  doorSteel: ['metal', null],
  doorFlatWhite: ['standard', '#f3f1eb'],
  doorFlatCream: ['standard', '#eee3c3'],
  doorVeneer: ['standard', '#c8a077'],
  doorPanelWhite: ['classic', '#f2efe7'],
  doorPanelWood: ['classic', '#8c5d38'],
};

/**
 * Modellen for en dørstil (temaets door): `style.model` velger selv (landskapets hus: 'exterior'), ellers etter bladet;
 * `style.tint` overstyrer fargen. @returns {{ id, file, handle, tint }} eller null (det bygde bladet)
 */
export function doorModelFor(style) {
  if (!style || style.model === null) return null;
  const [id, tint] = style.model ? [style.model, null] : LEAF_MODELS[style.leaf] ?? [];
  const model = DOOR_MODELS[id];
  if (!model) return null;
  return { id, file: model.file, handle: model.handle, tint: style.tint ?? tint ?? null };
}
