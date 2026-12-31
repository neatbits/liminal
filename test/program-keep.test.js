import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ProgramKeep } from '../src/view3d/program-keep.js';

/** En renderer som gir materialer med samme kildetekst samme program, som three.js. */
function fake() {
  const props = new Map(), programs = new Map();
  const get = (m) => props.get(m) ?? props.set(m, {}).get(m);
  const compile = (m) => {
    const key = m.fragmentShader + JSON.stringify(m.defines);
    if (!programs.has(key)) programs.set(key, { key });
    get(m).currentProgram = programs.get(key);
  };
  return { renderer: { properties: { get } }, compile };
}
const shader = (fragmentShader, extra = {}) => new THREE.ShaderMaterial({ fragmentShader, ...extra });

describe('skyggeleggere som beholdes (view3d/program-keep.js)', () => {
  it('holder programmet med et materiale uten uniformer, og rører ikke det ekte', () => {
    const { renderer, compile } = fake(), keep = new ProgramKeep();
    const map = new THREE.Texture(), m = shader('a', { uniforms: { map: { value: map } }, defines: { X: 1 } });
    compile(m);
    keep.hold(renderer, { material: m }, compile);
    const [[program, holder]] = keep.kept;
    expect(program).toBe(renderer.properties.get(m).currentProgram);
    expect(holder).not.toBe(m);
    expect(holder.uniforms).toEqual({});
    expect(m.uniforms.map.value).toBe(map);
  });

  it('holder hvert program én gang, og slipper det som er brukt for lengst siden', () => {
    const { renderer, compile } = fake(), keep = new ProgramKeep(2);
    const use = (code) => { const m = shader(code); compile(m); keep.hold(renderer, { material: m }, compile); };
    use('a'); use('b');
    let dropped = 0;
    [...keep.kept.values()][1].addEventListener('dispose', () => dropped++); // b
    use('a'); use('c');
    expect([...keep.kept.keys()].map((p) => p.key[0])).toEqual(['a', 'c']);
    expect(dropped).toBe(1);
  });

  it('lar materialer med onBeforeCompile og vanlige materialer være', () => {
    const { renderer, compile } = fake(), keep = new ProgramKeep();
    const patched = shader('a');
    patched.onBeforeCompile = () => {};
    const plain = new THREE.MeshBasicMaterial();
    for (const m of [patched, plain]) { compile(m); keep.hold(renderer, { material: m }, compile); }
    expect(keep.kept.size).toBe(0);
  });
});
