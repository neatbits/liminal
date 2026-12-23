// Mørket rundt T-banevogna mens den står i tunnelen (metrosleeve, core/object-catalog-metro.js; view3d/metro-ride.js viser det bare
// da): sorte vegger langs tunnelveggene og tvers over sporet foran og bak vogna, så det man ser ut av vinduene – også endevinduene –
// er mørke og lysene som glir forbi (trainstreak, nærmere vogna enn veggene). Forsiden mot +z, bunnen i y = 0.
import { box, parts } from './props-geo.js';

const [L, H, W] = [18.2, 4.6, 3.96];

export function metrosleeve() {
  return parts([{
    color: '#040404',
    geoms: [
      box(L, H, 0.02, 0, H / 2, -W / 2 + 0.01), box(L, H, 0.02, 0, H / 2, W / 2 - 0.01), // langs tunnelveggene
      box(0.02, H, W, -L / 2, H / 2, 0), box(0.02, H, W, L / 2, H / 2, 0), // foran og bak
    ],
  }]);
}
