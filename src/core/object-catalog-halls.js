// Gjenstandene i salene man ser ned i fra utsiktsnivåene i Noclip (gen/overlook-scenes-*.js): stupetårnet og bunnlyset i bassengene,
// operasjonssalen, gymsalen, pakkehallen, ballsalen og minigolfen. Bygget i world/props-halls-a.js og -b.js. Ren data.

export const HALL_OBJECTS = {
  // Bassengene
  divetower: { label: 'Diving tower', build: 'divetower', size: [3, 9.2, 6.4] },
  basinlight: { label: 'Basin light', build: 'basinlight', size: [0.9, 0.05, 0.9], flat: true, glow: 1.5, glowAt: 0.5, glowColor: '#58e0dc' },
  poolladder: { label: 'Pool ladder', build: 'poolladder', size: [0.6, 3.7, 0.5] },
  // Operasjonssalen
  tierbench: { label: 'Lecture bench', build: 'tierbench', size: [1.96, 0.95, 0.85] },
  theatrelamp: { label: 'Operating theatre lamp', build: 'theatrelamp', size: [2.6, 6.4, 2.6], mount: 'ceiling', glow: 5, glowAt: -0.3, glowLow: 3.2, glowColor: '#f4fbff' },
  // Gymsalen
  bleacher: { label: 'Bleachers', build: 'bleacher', size: [3.96, 2.5, 3.4] },
  gymvent: { label: 'Large floor vent', build: 'gymvent', size: [2.6, 0.1, 2.6] },
  // Pakkehallen
  conveyor: { label: 'Conveyor belt', build: 'conveyor', size: [2, 0.81, 0.96], surface: 0.8 },
  conveyorgate: { label: 'Conveyor scanner', build: 'conveyorgate', size: [2, 2, 1.3], glow: 0.35, glowAt: 1.3, glowColor: '#ff5a48' },
  // Ballsalen
  balltable: { label: 'Banquet table', build: 'balltable', size: [2.7, 1.3, 2.7], glow: 0.45, glowAt: 1.45, glowColor: '#ffca82' }, // o.v 1: en stol trukket ut
  chandelier: { label: 'Chandelier', build: 'chandelier', size: [2.8, 5, 2.8], mount: 'ceiling', glow: 4.5, glowAt: -0.3, glowLow: 3.2, glowColor: '#ffd9a0' },
  parquet: { label: 'Dance floor', build: 'parquet', size: [4, 0.02, 4], flat: true },
  // Minigolfen: o.v er hullet (GOLF_HOLES i world/props-halls-b.js); mølla står for seg selv, for vingene går rundt.
  golflane: { label: 'Minigolf hole', build: 'golflane', size: [2.2, 1.9, 6.4] },
  golfmill: { label: 'Minigolf windmill', build: 'golfmill', size: [2.4, 3.6, 6.4], wheel: { y: 2.35, speed: 0.55 } },
};
