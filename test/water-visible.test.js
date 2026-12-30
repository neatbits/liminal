import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { waterBlocks, waterRect, pixelRect, cropProjection, drawCropped } from '../src/world/water/visible.js';

const plane = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, -0.1, 0);
function look(from, to) {
  const camera = new THREE.PerspectiveCamera(75, 1.6, 0.05, 500);
  camera.position.set(...from);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return camera;
}
/** Et kvadrat vann x0…x1, z0…z1, i rutene på en halv meter som buildWaterData gir (lokalt: x, −z). */
function pool(x0, z0, x1, z1) {
  const pos = [];
  for (let x = x0; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) pos.push(x, -z, 0);
  return pos;
}

describe('utsnittet med vann (world/water/visible.js)', () => {
  it('rutene dekker hele flaten', () => {
    const blocks = waterBlocks(pool(1, 2, 11, 9));
    expect(Math.min(...blocks.map((b) => b[0]))).toBe(1);
    expect(Math.max(...blocks.map((b) => b[2]))).toBe(11);
    const area = blocks.reduce((s, b) => s + (b[2] - b[0]) * (b[3] - b[1]), 0);
    expect(area).toBeCloseTo(10 * 7);
  });

  it('dekker alt vannet i bildet, og er null når vannet er bak eller ved siden av', () => {
    const pos = pool(-3, -14, 3, -8);
    const blocks = waterBlocks(pos);
    const camera = look([0, 1.6, 0], [0, 1.2, -10]);
    const rect = waterRect(blocks, plane, camera);
    expect((rect[2] - rect[0]) * (rect[3] - rect[1])).toBeLessThan(0.6);
    const v = new THREE.Vector3();
    for (let k = 0; k < pos.length; k += 3) {
      v.set(pos[k], pos[k + 1], 0).applyMatrix4(plane).project(camera);
      expect(v.x / 2 + 0.5).toBeGreaterThan(rect[0]);
      expect(v.x / 2 + 0.5).toBeLessThan(rect[2]);
      expect(v.y / 2 + 0.5).toBeGreaterThan(rect[1]);
      expect(v.y / 2 + 0.5).toBeLessThan(rect[3]);
    }
    expect(waterRect(blocks, plane, look([0, 1.6, 0], [0, 1.2, 10]))).toBe(null);
    expect(waterRect(blocks, plane, look([0, 1.6, -11], [0, 1.2, -20]))).toEqual([0, 0, 1, 1]); // midt i bassenget
  });

  it('beskjæringen gir de samme pikslene', () => {
    const camera = look([0, 1.6, 0], [2, 1, -9]);
    const r = pixelRect([0.21, 0.13, 0.64, 0.57], 1000, 620);
    const cropped = cropProjection(camera.projectionMatrix.clone(), r, 1000, 620);
    for (const at of [[1, 0.3, -6], [2, 1, -9], [-1, 2, -30]]) {
      const a = new THREE.Vector3(...at).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
      const b = new THREE.Vector3(...at).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(cropped);
      expect(r.x + (b.x / 2 + 0.5) * r.w).toBeCloseTo((a.x / 2 + 0.5) * 1000, 6);
      expect(r.y + (b.y / 2 + 0.5) * r.h).toBeCloseTo((a.y / 2 + 0.5) * 620, 6);
      expect(b.z).toBeCloseTo(a.z, 9);
    }
  });

  it('speilbildet (three.js Reflector) er speilvendt sideveis: utsnittet følger med', () => {
    const reflector = new Reflector(new THREE.PlaneGeometry(1, 1));
    reflector.matrixAutoUpdate = false;
    reflector.matrixWorld.copy(plane);
    const camera = look([0, 1.6, 0], [2, 1, -9]);
    const none = () => {};
    reflector.onBeforeRender({ getRenderTarget: none, setRenderTarget: none, render: none, xr: {}, shadowMap: {}, state: { buffers: { depth: { setMask: none } } } }, {}, camera);
    for (const [x, y] of [[1, 6], [3, 9], [0, 12]]) {
      const uv = new THREE.Vector4(x, y, 0, 1).applyMatrix4(reflector.material.uniforms.textureMatrix.value);
      const screen = new THREE.Vector3(x, y, 0).applyMatrix4(plane).project(camera);
      expect(uv.x / uv.w).toBeCloseTo(1 - (screen.x / 2 + 0.5), 5);
      expect(uv.y / uv.w).toBeCloseTo(screen.y / 2 + 0.5, 5);
    }
  });

  it('nøstede drawCropped-kall (f.eks. to bassenger i Pool Day) ødelegger ikke ytre projeksjonsmatrise', () => {
    const scene = {};
    const mkTarget = () => ({ width: 512, height: 512, viewport: new THREE.Vector4(), scissor: new THREE.Vector4(), scissorTest: false });
    const outerCam = look([0, 3.4, 0], [0, 1.7, -8]);
    const innerCam = look([0, 3.4, 0], [0, -0.2, -12]);
    const outerOrig = outerCam.projectionMatrix.clone();
    const innerOrig = innerCam.projectionMatrix.clone();
    // Gi indre kamera en annerledes (skrå) 3. rad, slik Refractor gjør for ulike vannhøyder.
    innerCam.projectionMatrix.elements[6] = 0.42;
    innerOrig.copy(innerCam.projectionMatrix);

    drawCropped(scene, mkTarget(), [0, 0.2, 1, 1], false, () => {
      scene.onBeforeRender({}, scene, outerCam);
      drawCropped(scene, mkTarget(), [0, 0, 1, 0.5], false, () => {
        scene.onBeforeRender({}, scene, innerCam);
        scene.onAfterRender({}, scene, innerCam);
      });
      scene.onAfterRender({}, scene, outerCam);
    });
    expect(outerCam.projectionMatrix.elements).toEqual(outerOrig.elements);
    expect(innerCam.projectionMatrix.elements).toEqual(innerOrig.elements);
  });
});
