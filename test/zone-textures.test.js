import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ZoneTextures } from '../src/view3d/zone-textures.js';

const texture = () => {
  const t = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  t.gone = 0;
  t.addEventListener('dispose', () => t.gone++);
  return t;
};
const world = (...maps) => {
  const group = new THREE.Group();
  for (const map of maps) group.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { map: { value: map } } })));
  return { group };
};

describe('teksturene til områdene man har gått fra i Noclip', () => {
  it('tar bort bare det ingen verden bruker, og beholder bildet', () => {
    const [own, shared] = [texture(), texture()];
    const textures = new ZoneTextures();
    textures.leave(world(own, shared));
    expect(textures.release([world(shared).group])).toBe(false);
    expect([own.gone, shared.gone]).toEqual([1, 0]);
    expect(own.image.data).toHaveLength(4); // kan lastes opp igjen
  });

  it('tar en delt tekstur når det siste området som bruker den, kastes', () => {
    const shared = texture(), last = world(shared), textures = new ZoneTextures();
    textures.leave(world(shared));
    textures.release([last.group]);
    textures.leave(last);
    textures.release([]);
    expect(shared.gone).toBe(1);
  });

  it('tar noen om gangen', () => {
    const maps = Array.from({ length: 5 }, texture), textures = new ZoneTextures();
    textures.leave(world(...maps));
    expect(textures.release([], 2)).toBe(true);
    expect(maps.filter((t) => t.gone)).toHaveLength(2);
    expect(textures.release([], 9)).toBe(false);
    expect(maps.every((t) => t.gone === 1)).toBe(true);
  });

  it('lar render-mål være', () => {
    const target = new THREE.WebGLRenderTarget(4, 4), textures = new ZoneTextures();
    textures.leave(world(target.texture));
    expect(textures.left.size).toBe(0);
  });
});
