import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RestBatches } from '../src/world/rest-batches.js';

/** Fire kasser med samme materiale i to meters avstand, samlet. */
function row() {
  const parent = new THREE.Group(), material = new THREE.MeshBasicMaterial();
  const holders = [0, 2, 4, 6].map((x) => {
    const holder = new THREE.Group();
    holder.position.set(x, 0, 1);
    holder.add(new THREE.Mesh(new THREE.BoxGeometry(), material));
    parent.add(holder);
    return holder;
  });
  const rest = new RestBatches(parent);
  const jobs = rest.jobs(holders.map((holder) => ({ holder, meshes: holder.children })));
  return { parent, holders, rest, jobs };
}

/** Trekantene med areal i den samlede meshen, og hvilke kasser de hører til. */
function drawn(batch) {
  const { index, attributes: { position } } = batch.geometry, boxes = new Set();
  for (let i = 0; i < index.count; i += 3) if (index.getX(i) !== index.getX(i + 1)) boxes.add(Math.round(position.getX(index.getX(i)) / 2 - 0.01));
  return [...boxes].sort();
}

describe('ting som står i ro, tegnes samlet til de flyttes', () => {
  it('tegner hver ting nøyaktig ett sted', () => {
    const { holders, rest, jobs } = row();
    expect(jobs).toHaveLength(1);
    const batch = jobs[0]();
    const alone = () => holders.map((h) => h.children[0].visible);
    expect(alone()).toEqual([false, false, false, false]);
    expect(drawn(batch)).toHaveLength(4);

    holders[1].position.x += 0.5;
    rest.follow(holders[1]);
    expect(alone()).toEqual([false, true, false, false]);
    expect(drawn(batch)).toHaveLength(3);
    expect(holders[1].children[0].userData.replaced).toBe(false);

    holders[1].position.x -= 0.5; // rommet er satt tilbake
    rest.follow(holders[1]);
    expect(alone()).toEqual([false, false, false, false]);
    expect(drawn(batch)).toHaveLength(4);
  });

  it('merker en dør som åpnes, men ikke at fysikken setter seg', () => {
    const { holders, rest, jobs } = row();
    jobs[0]();
    holders[0].position.y -= 0.001;
    rest.follow(holders[0]);
    expect(holders[0].children[0].visible).toBe(false);
    holders[0].rotation.y = 0.02;
    rest.follow(holders[0]);
    expect(holders[0].children[0].visible).toBe(true);
  });

  it('tar ut det som ble flyttet før sammenslåingen var gjort', () => {
    const { holders, jobs } = row();
    holders[3].position.z = 9;
    const batch = jobs[0]();
    expect(holders[3].children[0].visible).toBe(true);
    expect(drawn(batch)).toHaveLength(3);
  });
});
