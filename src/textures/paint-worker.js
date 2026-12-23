// Bakgrunnstråden som maler teksturene (textures/remote.js): samme malere og samme frø som på hovedtråden, på et OffscreenCanvas.
// Svaret er råe piksler med nederste rad først, slik grafikkortet vil ha dem, og høydekartet til strukturen (textures/relief.js).
import { paintTexture } from './index.js';
import { heightField, isGlazed, reliefStrength } from './relief.js';

/** Radene i motsatt rekkefølge (canvas-teksturene lastes opp med flipY). */
function flipped(data, w, h) {
  const out = new Uint8Array(data.length), row = w * 4;
  for (let y = 0; y < h; y++) out.set(data.subarray(y * row, (y + 1) * row), (h - 1 - y) * row);
  return out;
}

self.onmessage = ({ data: { key } }) => {
  try {
    const canvas = paintTexture(key);
    const { width: w, height: h } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, w, h);
    let relief = null;
    if (reliefStrength(key)) {
      const height = heightField(data, w, h, { glazed: isGlazed(key) });
      const grey = new Uint8Array(w * h * 4).fill(255);
      for (let i = 0; i < w * h; i++) grey[i * 4] = grey[i * 4 + 1] = grey[i * 4 + 2] = height[i];
      relief = flipped(grey, w, h);
    }
    const color = flipped(data, w, h);
    self.postMessage({ key, w, h, color, relief }, relief ? [color.buffer, relief.buffer] : [color.buffer]);
  } catch (error) {
    self.postMessage({ key, error: String(error?.message ?? error) });
  }
};
