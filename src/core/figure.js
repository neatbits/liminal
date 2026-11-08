// Den sorte skikkelsen (Uncanny, Nightmare): høyde og bevegelse. Selve kroppen tegnes i en shader
// (view3d/figure-material.js), og AI-en står i world/monster-ai.js. Ren logikk.

export const FIGURE = {
  height: 2.4, // m: for høy til å være et menneske
  low: 1.95, // m: lavest, under lave tak (figureHeight)
  plane: [1.6, 2.75], // m: flaten kroppen tegnes på, med plass til røyken rundt
};

/** Høyden der den står: full høyde, men bøyd under taket (room = takhøyden over gulvet der) – aldri gjennom det. */
export const figureHeight = (room) => Math.min(FIGURE.height, Math.max(FIGURE.low, room - 0.1));

/** Det som synes av bevegelsen; AI-koordinatene og kollisjonen ligger på gulvet. */
export function figurePose(time, ai, player) {
  return {
    x: ai.x,
    y: ai.y,
    z: ai.z,
    yaw: Math.atan2(player.x - ai.x, player.z - ai.z), // flaten vender alltid mot den som ser
    sway: Math.sin(time * 0.9) * 0.05 + Math.sin(time * 2.3 + 0.7) * 0.015,
  };
}
