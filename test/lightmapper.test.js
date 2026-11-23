import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createLightmapper, setLightmaps } from '../src/world/lightmapper.js';

/** En verden med et gulv på 2 × 1 m (to firkanter) og en dør (som ikke skal få lyskart). */
function world() {
  const group = new THREE.Group();
  const geometry = (x0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, 0, x0, 0, 1, x0 + 1, 0, 1, x0 + 1, 0, 0], 3));
    g.setAttribute('aAo', new THREE.Float32BufferAttribute([1, 1, 1, 1], 1));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const shared = { uBoost: { value: 1 } };
  const material = new THREE.ShaderMaterial({ uniforms: { ...shared }, defines: { USE_COLOR: '' }, vertexShader: 'void main(){}', fragmentShader: 'void main(){}' });
  for (const [name, x0] of [['floor', 0], ['floor', 1], ['leaf', 2]]) {
    const mesh = new THREE.Mesh(geometry(x0), material);
    mesh.name = name;
    group.add(mesh);
  }
  const field = { sampleFresh: (x) => [x, x, x, 0, 0, 0, 0] };
  return { group, material, shared, field };
}

describe('lyskartene for en verden (world/lightmapper.js)', () => {
  it('regnes ut i bakgrunnen og byttes inn for de store flatene, med de samme delte uniformene', async () => {
    const { group, material, shared, field } = world();
    const lm = createLightmapper(group, field);
    expect(lm.state).toBe('idle');
    lm.enable(true);
    await lm.ready;
    expect(lm.state).toBe('ready');
    const [a, b, door] = group.children;
    expect(a.material).not.toBe(material);
    expect('USE_LIGHTMAP' in a.material.defines).toBe(true);
    expect(a.material).toBe(b.material); // ett lyskartmateriale per vanlig materiale
    expect(a.material.uniforms.uBoost).toBe(shared.uBoost); // strømmen virker fortsatt
    // Lyskartet glir inn over lyset i hjørnene (ett felles tall for verdenen); uten bilder (Node) er det inne med en gang.
    expect(a.material.uniforms.uLmMix).toBe(b.material.uniforms.uLmMix);
    expect(a.material.uniforms.uLmMix.value).toBe(1);
    expect(a.geometry.attributes.aLmUv.count).toBe(4);
    expect(door.material).toBe(material); // dører har fortsatt lyset i hjørnene
    lm.enable(false);
    expect(a.material).toBe(material);
    lm.enable(true);
    expect('USE_LIGHTMAP' in a.material.defines).toBe(true); // uten å regne på nytt
    lm.dispose();
  });

  it('avbrytes når valget slås av underveis, og regnes ut på nytt når det slås på igjen', async () => {
    const { group, material, field } = world();
    const lm = createLightmapper(group, field);
    lm.enable(true);
    lm.enable(false);
    expect(lm.state).toBe('idle');
    await new Promise((r) => setTimeout(r, 60));
    expect(group.children[0].material).toBe(material);
    lm.enable(true);
    await lm.ready;
    expect(lm.state).toBe('ready');
    lm.dispose();
    expect(lm.state).toBe('disposed');
  });

  it('valget i grafikkmenyen gjelder alle verdenene, også de som lages etterpå', async () => {
    const [w1, w2] = [world(), world()];
    const first = createLightmapper(w1.group, w1.field);
    setLightmaps(true);
    const later = createLightmapper(w2.group, w2.field);
    await Promise.all([first.ready, later.ready]);
    expect([first.state, later.state]).toEqual(['ready', 'ready']);
    setLightmaps(false);
    expect(w1.group.children[0].material).toBe(w1.material);
    expect(w2.group.children[0].material).toBe(w2.material);
    first.dispose();
    later.dispose();
  });
});
