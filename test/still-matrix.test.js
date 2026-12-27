import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { restMatrices, restWhole } from '../src/world/still-matrix.js';

/** scene > a > b, som i viewer.js. */
function tree() {
  const scene = new THREE.Scene(), a = new THREE.Group(), b = new THREE.Mesh();
  scene.matrixAutoUpdate = false;
  a.position.set(1, 0, 0);
  b.position.set(0, 2, 0);
  scene.add(a);
  a.add(b);
  restMatrices(a);
  scene.updateMatrixWorld();
  return { scene, a, b };
}
const at = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray();

describe('plasseringer som bare regnes ut når noe har flyttet seg', () => {
  it('regner ut første gang, og så ikke igjen', () => {
    const { scene, a, b } = tree();
    expect(at(b)).toEqual([1, 2, 0]);
    const spies = [a, b].map((o) => vi.spyOn(o.matrixWorld, 'multiplyMatrices'));
    scene.updateMatrixWorld();
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });

  it('følger flytting, dreiing og skalering, også av forelderen', () => {
    const { scene, a, b } = tree();
    a.position.x = 5;
    scene.updateMatrixWorld();
    expect(at(b)).toEqual([5, 2, 0]);
    a.rotation.z = Math.PI;
    a.scale.setScalar(2);
    scene.updateMatrixWorld();
    expect(at(b)[1]).toBeCloseTo(-4);
    b.position.y = 3;
    expect(b.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(-6); // utenom bildet
    scene.updateMatrixWorld();
    expect(at(b)[1]).toBeCloseTo(-6);
  });

  it('følger med til en ny forelder uten å være flyttet selv', () => {
    const { scene, b } = tree();
    const c = new THREE.Group();
    c.position.set(0, 0, 9);
    scene.add(c);
    c.add(b);
    scene.updateMatrixWorld();
    expect(at(b)).toEqual([0, 2, 9]);
  });
});

describe('noe spør om plassen til én del rett etter at alt er flyttet (byttet av område i Noclip)', () => {
  it('delen svarer riktig, og de andre delene følger også med', () => {
    const { scene, a, b } = tree();
    const other = new THREE.Mesh(), deep = new THREE.Mesh();
    other.position.set(0, 0, 3);
    b.add(deep);
    a.add(other);
    restMatrices(a);
    scene.updateMatrixWorld();
    a.position.x = -51;
    expect(deep.getWorldPosition(new THREE.Vector3()).toArray()).toEqual([-51, 2, 0]);
    expect(deep.getWorldPosition(new THREE.Vector3()).toArray()).toEqual([-51, 2, 0]); // også andre gang
    scene.updateMatrixWorld();
    expect(at(a)).toEqual([-51, 0, 0]);
    expect(at(b)).toEqual([-51, 2, 0]);
    expect(at(other)).toEqual([-51, 0, 3]);
  });

  it('et spørsmål uten at noe er flyttet, gir ikke nytt arbeid i neste bilde', () => {
    const { scene, a, b } = tree();
    b.getWorldPosition(new THREE.Vector3());
    const spies = [a, b].map((o) => vi.spyOn(o.matrixWorld, 'multiplyMatrices'));
    scene.updateMatrixWorld();
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});

describe('gjenstander som bare flyttes hele', () => {
  it('besøker ikke delene mens de står stille, men følger med når gjenstanden eller rommet flyttes', () => {
    const { scene, a, b } = tree();
    restWhole(a);
    const visit = vi.spyOn(b, 'updateMatrixWorld');
    scene.updateMatrixWorld();
    expect(visit).not.toHaveBeenCalled();
    a.position.z = 4;
    scene.updateMatrixWorld();
    expect(at(b)).toEqual([1, 2, 4]);
    scene.position.x = 10;
    scene.updateMatrix();
    scene.updateMatrixWorld();
    expect(at(b)).toEqual([11, 2, 4]);
  });
});
