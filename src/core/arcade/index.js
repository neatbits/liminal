// Spillene på arkademaskinene, etter motivet på maskinen (core/arcades.js). Hvert spill: { keys, start(rand), step(s, dt, inp, rand),
// draw(s, pen, farger) }, der s er tilstanden (kit.js base). inp: x og y (−1..1, y opp), fire (holdt), hit (trykket nå), tapX og tapY
// (trykk i en retning, med gjentakelse når den holdes). Kabinettet rundt (tittel, liv, rekord): cabinet.js. Ren logikk.
import space from './space.js';
import road from './road.js';
import ocean from './ocean.js';
import maze from './maze.js';
import lunar from './lunar.js';
import blocks from './blocks.js';
import jungle from './jungle.js';
import robot from './robot.js';
import tennis from './tennis.js';
import pinball from './pinball.js';

export const GAMES = { space, road, ocean, maze, lunar, blocks, jungle, robot, tennis, pinball };
