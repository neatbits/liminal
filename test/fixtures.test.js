import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LIGHT } from '../src/core/level.js';
import { buildFixtures, deadLight } from '../src/world/fixtures.js';

// Mørkt til venstre for x = 5, fullt lys til høyre; en blinkende lampe gir litt ekstra lys ved x = 10.
const field = {
  sample: (x) => (x < 5 ? [0, 0, 0, 0, 0, 0, 0] : [1, 1, 1, x === 10 ? 0.4 : 0, 0, 0, 0]),
  color: [1, 0.5, 0.25],
  ambient: [0.2, 0.2, 0.2],
};
const theme = { fixture: { shape: 'box', size: [1, 0.05, 0.5], color: '#ffffff', glow: 1.5, frame: '#cccccc' } };
const lamp = (x, state) => ({ x, z: 2, top: 3, state, group: 0 });

/** Instansfargene (rgb) i en instansiert mesh. */
const colors = (mesh) => [...Array(mesh.count)].map((_, i) => mesh.getColorAt(i, new THREE.Color()).r);

describe('lysarmaturene (world/fixtures.js)', () => {
  it('ødelagte armaturer og rammene deres får lyset fra rommet, så de er mørke i mørket', () => {
    const fx = buildFixtures([lamp(2, LIGHT.BROKEN), lamp(8, LIGHT.BROKEN), lamp(6, LIGHT.ON)], theme, field);
    const dead = fx.group.children.filter((m) => m.instanceColor);
    expect(dead).toHaveLength(2); // glasset og rammen
    for (const mesh of dead) expect(colors(mesh)).toEqual([0, 1]);
    fx.dispose();
  });

  it('blinkende lys regnes som halvt på, i lampens farge', () => {
    deadLight(field, lamp(10)).forEach((v, c) => expect(v).toBeCloseTo([1.2, 1.1, 1.05][c]));
  });

  it('oversikten legger omgivelseslyset tilbake der det er mørkt (som world/fill.js)', () => {
    const fx = buildFixtures([lamp(2, LIGHT.BROKEN)], theme, field);
    const mesh = fx.group.children.find((m) => m.instanceColor);
    fx.setBoost(1.6);
    expect(colors(mesh)[0]).toBeCloseTo(0.2);
    fx.setBoost(1);
    expect(colors(mesh)[0]).toBe(0);
    fx.dispose();
  });

  it('under strømbrudd slukner både lampene, rammene og de ødelagte armaturene', () => {
    const fx = buildFixtures([lamp(8, LIGHT.BROKEN), lamp(6, LIGHT.ON)], theme, field);
    fx.update([1, 1, 1, 1], 0);
    const color = (mesh) => mesh.material.color ?? mesh.material.uniforms.uColor.value; // lyskjeglene har egen shader (world/lamp-halos.js)
    for (const mesh of fx.group.children) expect(color(mesh).getHex()).toBe(0);
    fx.update([1, 1, 1, 1], 1);
    expect(fx.group.children.every((mesh) => color(mesh).getHex() > 0)).toBe(true);
    fx.dispose();
  });
});
