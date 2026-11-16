// Skyggen i Night Shift (gen/shift-graph.js; tegnet av view3d/shift-figure.js): «It doesn't walk while you're watching it. It only arrives.» Den står på et punkt og
// hopper til det neste mot vaktrommet når ingen ser verken punktet den står på eller det den skal til – aldri mens et kamera (eller du)
// ser den. Lyd lokker den (lure): et punkt innenfor hørevidden blir målet til den har vært der en stund; samme sted lokker dårligere
// for hver gang (heard, glemmes sakte). Står den usett ved døren lenge nok, tar den deg. Ren logikk; rand gir de samme nettene.
import { openNodes, route } from './shift-graph.js';
import { WINGS } from './shift.js';

/**
 * Nettene (1–7): s mellom hoppene, hørevidden i hopp, s ved døren før den tar deg, sjansen for en omvei, s før den begynner, og s
 * man kan se på den før bildet (eller lyset) faller ut (gen/shift-gaze.js).
 */
export const NIGHTS = [
  { hop: 16, hearing: 5, door: 9, wander: 0.2, start: 45, stare: 20 },
  { hop: 14, hearing: 5, door: 8, wander: 0.18, start: 40, stare: 18 },
  { hop: 12.5, hearing: 4, door: 7, wander: 0.15, start: 35, stare: 16 },
  { hop: 11, hearing: 4, door: 6, wander: 0.13, start: 30, stare: 14 },
  { hop: 10, hearing: 4, door: 5.5, wander: 0.1, start: 25, stare: 12 },
  { hop: 9, hearing: 3, door: 5, wander: 0.08, start: 20, stare: 10 },
  { hop: 8, hearing: 3, door: 4.5, wander: 0.06, start: 15, stare: 9 },
];
export const LURE = { cooldown: 12, tired: 2, forget: 60 }; // s mellom lydene; så mange ganger samme sted før det ikke virker; s for å glemme én
export const SHIFT_LENGTH = 480; // s: 00:00 til 06:00

export class Stalker {
  /** @param facility shiftFacility(), night 1–7, rand: tilfeldige tall (fast frø gir samme natt) */
  constructor(facility, night, rand) {
    this.f = facility;
    this.p = NIGHTS[Math.max(0, Math.min(NIGHTS.length - 1, night - 1))];
    this.open = openNodes(facility, night);
    this.rand = rand;
    const wings = Math.min(WINGS.length, night + 1);
    this.node = facility.wings[Math.floor(rand() * wings)].deep; // innerst i en av de åpne fløyene
    this.goal = 'guard';
    this.wait = this.p.start;
    this.linger = 0; // s den blir ved lyden før den går mot vaktrommet igjen
    this.cooldown = 0;
    this.heard = new Map(); // punkt → hvor mange ganger det har lokket
    this.atDoor = 0;
    this.caught = false;
  }

  /** Neste punkt: mot målet, av og til en omvei til et annet åpent nabopunkt. */
  _next() {
    if (this.goal === this.node) return null;
    const near = [...this.f.nodes.get(this.node).edges].filter((id) => this.open.has(id) && id !== 'guard');
    if (this.goal === 'guard' && near.length > 1 && this.rand() < this.p.wander) return near[Math.floor(this.rand() * near.length)];
    return route(this.f, this.node, this.goal, this.open)?.[1] ?? null;
  }

  /**
   * dt s; watched: punktene som ses akkurat nå (kameraet på skjermen, og det man ser fra vaktrommet). Returnerer { from, to } når den
   * flyttet seg, ellers null. this.caught blir sann når den tar deg.
   */
  update(dt, watched) {
    if (this.caught) return null;
    this.cooldown = Math.max(0, this.cooldown - dt);
    for (const [id, n] of this.heard) n - dt / LURE.forget <= 0 ? this.heard.delete(id) : this.heard.set(id, n - dt / LURE.forget);
    if (this.node === 'guard' && this.goal === 'guard') {
      // Blikket holder den der, men får den ikke bort (det gjør lyden): hvert utfall i lyset (gen/shift-gaze.js) gir den tid.
      if (!watched.has('guard')) this.atDoor += dt;
      if (this.atDoor >= this.p.door) this.caught = true;
      return null;
    }
    if (this.node === this.goal && this.goal !== 'guard' && (this.linger -= dt) <= 0) this.goal = 'guard';
    if ((this.wait -= dt) > 0 || watched.has(this.node)) return null;
    const to = this._next();
    if (!to || watched.has(to)) return null;
    const from = this.node;
    this.node = to;
    this.atDoor = 0;
    this.wait = this.p.hop * (0.75 + 0.5 * this.rand());
    return { from, to };
  }

  /**
   * Blikket ble for mye (gen/shift-gaze.js): den drar nå, også om noen ser (den svever ut, view3d/shift-drift.js). Returnerer
   * { from, to }, eller null når den ikke har noe sted å dra (ved døren, eller ved lyden den gikk til).
   */
  leave() {
    if (this.caught || this.node === 'guard') return null;
    const to = this._next();
    if (!to) return null;
    const from = this.node;
    this.node = to;
    this.atDoor = 0;
    this.wait = this.p.hop * (0.75 + 0.5 * this.rand());
    return { from, to };
  }

  /** Lyd ved punktet id: 'heard' (den går dit), 'far' (for langt unna), 'ignored' (samme sted for ofte) eller 'cooldown'. */
  lure(id) {
    if (this.cooldown > 0) return 'cooldown';
    this.cooldown = LURE.cooldown;
    const path = route(this.f, this.node, id, this.open);
    if (!path || path.length - 1 > this.p.hearing) return 'far';
    const n = this.heard.get(id) ?? 0;
    this.heard.set(id, n + 1);
    if (n >= LURE.tired) return 'ignored';
    this.goal = id;
    this.linger = this.p.hop * 1.5;
    if (this.node === 'guard') this.wait = Math.min(this.wait, 2); // ved døren går den så snart du ser bort
    return 'heard';
  }

  /** Hvor mange hopp den er fra døren (til lyden og varslene i view3d). */
  hopsToDoor() {
    return (route(this.f, this.node, 'guard', this.open)?.length ?? 1) - 1;
  }
}
