// Bakgrunnstråden som lager byen rundt et Noclip-område (world/city-remote.js): oppsettet og verteksene.
import { cityLayout } from './flight-city.js';
import { cityArrays } from './flight-city-geometry.js';

self.onmessage = ({ data: { id, spec, size } }) => {
  try {
    const city = cityLayout(spec, size);
    const made = cityArrays(city);
    self.postMessage({ id, made: { city, ...made } }, [...Object.values(made.arrays), made.index].map((a) => a.buffer));
  } catch (error) {
    self.postMessage({ id, error: String(error?.message ?? error) });
  }
};
