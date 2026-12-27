// Nivå 54 i Noclip, skrivemaskinen (brev 54: «A check-in desk with a typewriter on it. On the paper: … My first letter, word for
// word. Typed.»): en høy innsjekkingshall uten et menneske. En lang rad like skranker mot nordveggen, tomme køsperrer foran dem,
// avgangstavler midt i hallen og seterader mot vinduene i sør. På én av plassene i raden står en gammel kontorpult i stedet for en
// skranke, med en skrivemaskin og en stol bak – skrivemaskinen er nivåets sperreting (gen/gate-items.js: arket er brev 1). Ren logikk.
import { LIGHT } from '../core/level.js';
import { hall, lightGrid, windowRow, put, fit } from './scene-kit.js';
import { trimHall } from './hall-trim.js';

export const CHECKIN = {
  SIZE: [64, 36],
  HEIGHT: 4.6, // m: en høy hall
  FREE: 4, // ruter fri langs endeveggene
  DESKS: 4, // ruter mellom skrankene
  QUEUE: [4, 6], // radene med køsperrer, fra nordveggen
  GAP: 7, // en åpning i sperrene for hver GAP. rute (forskjøvet mellom radene: sikksakk)
  SEATS: [5, 9], // seteradene, fra sørveggen
};

export function checkinLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, FREE, DESKS, QUEUE, GAP, SEATS } = CHECKIN;
  const { level, x0, x1, z0, z1 } = hall('airport', SIZE, HEIGHT, name, margin);
  windowRow(level, level.h - 1, x0, x1, 5); // glassveggen mot rullebanen
  // Skrankene: forsiden mot sør (+z), bagasjebåndet på østsiden. Én av plassene midt i raden er pulten.
  const slots = [];
  for (let x = x0 + FREE + 1; x + 2 <= x1 - FREE; x += DESKS) slots.push(x);
  const old = slots[Math.floor(slots.length / 2) + (rand() < 0.5 ? -1 : 1) * (1 + Math.floor(rand() * 2))];
  for (const x of slots) {
    if (x !== old) {
      put(level, 'checkin', x, z0 + 1, 0);
      continue;
    }
    put(level, 'desk', x, z0 + 1, 0);
    put(level, 'typewriter', x, z0 + 1, 2, { gateSpot: true }); // på pulten, vendt mot stolen bak
    put(level, 'officechair', x, z0, 0); // tom, skjøvet litt ut
    level.lights[(z0 + 1) * level.w + x] = LIGHT.ON; // lyset rett over pulten
  }
  // Køsperrene: lange rader på tvers med åpninger i sikksakk – en kø for et fly som ikke går.
  QUEUE.forEach((dz, k) => {
    for (let x = x0 + FREE; x <= x1 - FREE; x++) if ((x - x0 + k * 3) % GAP) put(level, 'stanchion', x, z0 + dz, 0);
  });
  // Avgangstavlene midt i hallen, mot setene, og setene i rader mot vinduene.
  const mid = Math.floor((z0 + z1) / 2);
  for (let x = x0 + 10; x <= x1 - 10; x += 12) put(level, 'fids', x, mid, 0);
  for (const dz of SEATS) {
    for (let x = x0 + FREE + 2, n = 0; x + 1 <= x1 - FREE; x += 3, n++) if (n % 5 !== 2) put(level, 'airportseats', x, z1 - dz, 0);
  }
  // Noen bagasjetraller som er blitt stående, og en koffert ved sperrene.
  for (let k = 0; k < 3; k++) put(level, 'luggagecart', x0 + 2 + k, z0 + 2, 0);
  put(level, 'suitcase', old + 2, z0 + 2, 1);
  // Lyset: glissent i den høye hallen, over køen og setene.
  lightGrid(level, [x0, z0, x1, z1], [5, 5], [2, 3]);
  // Skiltene over køen, og bjelkene i taket.
  for (const [x, v] of [[x0 + 8, 7], [Math.floor((x0 + x1) / 2), 4], [x1 - 8, 0]]) fit(level, 'airsign', x, z0 + 9, 0, { v });
  trimHall(level, [x0, z0, x1, z1], { from: 5, step: 10, pilasters: false });
  return level;
}
