// Bakgrunnstråden for lys (world/bake-worker.js) mot regningen på hovedtråden: samme tall.
import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createLevel, setLight, TILE, LIGHT } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { getTheme } from '../src/core/themes.js';
import { createLightField } from '../src/world/lighting.js';
import { bakeLight } from '../src/world/object-light.js';
import { lightmapBaker } from '../src/world/lightmap-bake.js';

const sent = [];
const inbox = { onmessage: null };
let remote;

beforeAll(async () => {
  // Tråden kjøres i samme prosess: meldingene kopieres som mellom ekte tråder.
  vi.stubGlobal('self', { postMessage: (m) => queueMicrotask(() => sent.at(-1).onmessage({ data: structuredClone(m) })) });
  await import('../src/world/bake-worker.js');
  inbox.onmessage = globalThis.self.onmessage;
  vi.stubGlobal('Worker', class {
    constructor() { sent.push(this); }
    postMessage(m) { const data = structuredClone(m); setTimeout(() => inbox.onmessage({ data })); }
  });
  remote = await import('../src/world/bake-remote.js');
});

function room() {
  const level = createLevel({ w: 16, h: 8 });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 14, z1: 6 }), TILE.FLOOR);
  fillTiles(level, rectIndices(level, { x0: 8, z0: 0, x1: 8, z1: 3 }), TILE.WALL);
  for (const [x, z] of [[3, 3], [11, 3], [6, 5]]) setLight(level, x, z, x === 6 ? LIGHT.FLICKER : LIGHT.ON);
  return level;
}
const fieldOf = (level) => createLightField(level, getTheme(level.theme));

describe('lys i bakgrunnen (world/bake-remote.js)', () => {
  it('gir de samme hjørnene som på hovedtråden, også for flere kopier av samme modell', async () => {
    const level = room(), field = fieldOf(level);
    const geometry = new THREE.BoxGeometry(0.6, 1.2, 0.4, 3, 3, 3);
    for (const x of [4.3, 6.2, 10.7]) {
      const matrix = new THREE.Matrix4().makeRotationY(x).setPosition(x, 0.6, 3.1);
      const normals = new THREE.Matrix3().getNormalMatrix(matrix);
      const { out } = await remote.bakeVerticesRemote(field, geometry, matrix, normals, true);
      const here = bakeLight(geometry, matrix, fieldOf(level), true);
      expect(out.light).toEqual(here.attributes.aLight.array);
      expect(out.flick).toEqual(here.attributes.aFlick.array);
      expect(out.backLight).toEqual(here.attributes.aBackLight.array);
    }
  });

  it('en kastet verden svarer null', async () => {
    const field = fieldOf(room());
    const pos = new Float32Array([1, 0, 1, 1, 0, 6, 14, 0, 6, 14, 0, 1]);
    const waiting = remote.bakeLightmapRemote(field, pos);
    remote.dropBaking(field);
    expect(await waiting).toBe(null);
    expect(await remote.bakeLightmapRemote(field, pos)).toBe(null);
  });

  it('lyskartet er det samme', async () => {
    const level = room();
    const pos = new Float32Array([1, 0, 1, 1, 0, 6, 14, 0, 6, 14, 0, 1]);
    const { out } = await remote.bakeLightmapRemote(fieldOf(level), pos);
    const here = lightmapBaker(pos, fieldOf(level));
    while (!here.run(50));
    expect(out.A).toEqual(here.out.A);
    expect(out.uv).toEqual(here.out.uv);
  });
});
