// Forhallene på nivå 2 i Noclip (gen/scene-coats.js): rommene utenfor det samme rommet er et kontor som noen har forlatt midt på
// dagen. De to forhallene er møblert likt, speilvendt. Alt står langs veggene, så gangene får komme ut hvor som helst. Ren logikk.
import { fit } from './scene-kit.js';

/** outer: den ytre kolonnen (gangene kommer inn der), inner: kolonnen inntil rekken av rom; side: rot mot rommet fra veggen. */
export function dressLobby(level, { inner, outer, z0, z1, side }) {
  const dir = Math.sign(outer - inner), mid = (z0 + z1) >> 1;
  const at = (k) => inner + dir * k;
  // Veggen mot rommene: oppslag og plakater (ingen klokke: den er bare i de like rommene), med benk og planter under.
  for (const [id, dz, more] of [['corkboard', -4, {}], ['wallboard', -8, {}], ['corkboard', 5, {}], ['classposter', 8, { v: 3 }]]) fit(level, id, inner, mid + dz, side, more);
  for (const [id, dz] of [['waitingchairs', -5], ['waitingchairs', 5], ['watercooler', 3], ['pottedplant', -10], ['yucca', 10], ['trashcan', -3]]) fit(level, id, inner, mid + dz, side);
  // Endeveggene: kopimaskinen og arkivskapene i nord, en sofakrok i sør.
  fit(level, 'copier', at(1), z0, 0);
  for (const k of [3, 4]) fit(level, 'filecabinet', at(k), z0, 0);
  fit(level, 'corkboard', at(3), z0, 0);
  fit(level, 'sofa', at(2), z1, 2);
  fit(level, 'pottedpalm', at(4), z1, 2);
  fit(level, 'table', at(3), z0 + 3, side === 1 ? 3 : 1);
  fit(level, 'papers', at(3), z0 + 3, 0);
}
