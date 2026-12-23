import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { uploadInStrips, uploadTextures } from '../src/world/texture-strips.js';

// En renderer som bare husker kallene (world/texture-strips.js bruker initTexture, properties, state og texSubImage2D).
function fakeRenderer() {
  const props = new Map();
  const calls = { init: [], rows: [], mipmaps: 0 };
  const gl = {
    TEXTURE_2D: 1, RGBA: 2, UNSIGNED_BYTE: 3, UNPACK_FLIP_Y_WEBGL: 4, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 5, UNPACK_ALIGNMENT: 6,
    texSubImage2D: (target, level, x, y, w, h, format, type, data) => calls.rows.push({ y, h, data: [...data] }),
    generateMipmap: () => calls.mipmaps++,
  };
  const renderer = {
    calls,
    properties: { get: (t) => (props.has(t) || props.set(t, {}), props.get(t)) },
    state: { bindTexture() {}, pixelStorei() {} },
    getContext: () => gl,
    initTexture(t) {
      calls.init.push(t.source.dataReady);
      Object.assign(renderer.properties.get(t), { __webglTexture: {}, __version: t.version });
    },
  };
  return renderer;
}

/** Rad r har verdien r i alle bytene, så rekkefølgen kan leses av. */
function rows(width, height) {
  const data = new Uint8Array(width * height * 4);
  for (let r = 0; r < height; r++) data.fill(r % 256, r * width * 4, (r + 1) * width * 4);
  return data;
}

describe('opplasting i striper', () => {
  beforeEach(() => vi.stubGlobal('requestAnimationFrame', (fn) => setTimeout(fn, 0)));
  afterEach(() => vi.unstubAllGlobals());

  it('laster opp en stor DataTexture rad for rad over flere bilder, uten data i første kall', async () => {
    const [w, h] = [1024, 600]; // 2,4 MB: tre striper à 1 MB
    const t = new THREE.DataTexture(rows(w, h), w, h, THREE.RGBAFormat);
    t.needsUpdate = true;
    const r = fakeRenderer();
    await uploadInStrips(r, t);
    expect(r.calls.init).toEqual([false]); // bare plassen
    expect(t.source.dataReady).toBe(true);
    expect(r.calls.rows.map((s) => s.y)).toEqual([0, 256, 512]);
    expect(r.calls.rows.reduce((n, s) => n + s.h, 0)).toBe(h);
    expect(r.calls.rows.every((s) => s.data.length === s.h * w * 4 && s.data[0] === s.y % 256)).toBe(true);
    expect(r.calls.mipmaps).toBe(0); // DataTexture uten mipmaps
  });

  it('laster opp canvas i ett kall (å lese dem ut koster mer enn det sparer)', async () => {
    const canvas = { width: 2048, height: 2048, getContext: () => { throw new Error('ikke les canvaset'); } };
    const t = new THREE.CanvasTexture(canvas);
    const r = fakeRenderer();
    await uploadInStrips(r, t);
    expect(r.calls.init).toEqual([true]);
    expect(r.calls.rows).toEqual([]);
  });

  it('små teksturer i ett kall, og det som er oppe, lastes ikke opp igjen', async () => {
    const small = new THREE.DataTexture(rows(64, 64), 64, 64, THREE.RGBAFormat);
    small.needsUpdate = true;
    const r = fakeRenderer();
    await uploadInStrips(r, small);
    expect(r.calls.init).toEqual([true]);
    expect(r.calls.rows).toEqual([]);
    await uploadInStrips(r, small);
    expect(r.calls.init).toHaveLength(1);
  });

  it('finner teksturene i en gjenstand og hopper over render-mål', async () => {
    const map = new THREE.DataTexture(rows(8, 8), 8, 8, THREE.RGBAFormat);
    map.needsUpdate = true;
    const target = new THREE.WebGLRenderTarget(4, 4);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uMap: { value: map }, uRt: { value: target.texture } } }));
    const r = fakeRenderer();
    await uploadTextures(r, new THREE.Group().add(mesh));
    expect(r.calls.init).toEqual([true]);
    expect(r.properties.get(map).__version).toBe(map.version);
  });
});
