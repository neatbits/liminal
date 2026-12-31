// Byens skyggelegger (world/flight-city-mesh.js) er den tyngste i spillet: 1,4 s å kompilere (D3D) på et raskt kort, 3 s på et svakt. Begge
// variantene – med egen dis (byen rundt et nivå) og med rommets tåke (bynivåene og havet) – kompileres derfor i bakgrunnen mens
// lasteskjermen eller menyen vises (view3d/shader-warm.js). Før kom den ene først ved det første bynivået, og da kunne bildet stå i 0,4 s.
import * as THREE from 'three';
import { cityLayout } from '../world/flight-city.js';
import { createFlightCity } from '../world/flight-city-mesh.js';
import { compileFor } from './compile.js';

let kept = null; // holder programmene i live

/** Ett hus og ingen by ellers: skyggeleggeren er den samme. */
function tinyCities() {
  const everywhere = [[-9000, -9000, 9000, 9000]];
  const layout = cityLayout({ ground: -10, keep: everywhere, blocks: [[0, -10, 0, 1, 1, 1, 0]], origin: [0, 0] }, [8, 8]);
  const group = new THREE.Group();
  for (const haze of [{ color: new THREE.Color(1, 1, 1), density: 0.001 }, null]) group.add(createFlightCity(layout, null, { haze }).group);
  return group;
}

export function warmCity(viewer) {
  if (kept) return Promise.resolve();
  kept = tinyCities();
  return compileFor(viewer, kept).catch(() => {});
}
