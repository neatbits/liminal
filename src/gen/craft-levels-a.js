// De første 8 skreddersydde bakkenivå-rommene i Noclip (13, 15, 17, 23, 25, 31, 37, 51):
// erstatter gjentakende mezzanin- og sikksakk-baner med varierte, ekte romsekvenser, pustepauser
// og monumentale haller i bakkenivå (uten opphøyd bro over grop). Ren logikk.
import { FINISH } from '../core/finishes.js';
import { craftLevel, carve, passage, pillars, cityWindows, put, face, basin } from './craft-kit.js';
import { rimLeds } from './overlook-kit.js';
import { marketHall } from './market-hall.js';
import { arrivalsHall } from './arrivals-hall.js';
import { trimHall } from './hall-trim.js';
import { wallLamps } from './hotel-dress.js';

export const CRAFT_A = {
  // 13 (backrooms:damp) – Venterommet (intim pustepause): smal fuktig gang → stille venterom med vinduer mot byen og én summende TV → utgang.
  13(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'backrooms', variant: 'damp', w: 46, h: 24, height: 3.6, fog: 0.28, name, ...opts });
    carve(level, [x0, cz - 2, x0 + 7, cz + 2], { lamp: 5 });
    carve(level, [x0 + 8, 1, x1 - 8, level.h - 2], { ceil: 42, lamp: 6 });
    carve(level, [x1 - 7, cz - 2, x1, cz + 2], { lamp: 5 });
    cityWindows(level, 'N', x0 + 10, x1 - 10, 3);
    cityWindows(level, 'S', x0 + 10, x1 - 10, 4);
    const cx = level.w >> 1;
    for (let x = cx - 5; x <= cx + 5; x += 2) put(level, { id: 'foldingchair', x, z: cz + 4, rot: 0 });
    put(level, { id: 'tv', x: cx, z: cz - 5, rot: 2 });
    put(level, { id: 'desk', x: x0 + 11, z: cz - 6, rot: 0 });
    put(level, { id: 'desklamp', x: x0 + 11, z: cz - 6, rot: 0 });
    return level;
  },

  // 15 (playroom:tunnels) – Skumgummi-labyrinten: lav fargerik lekesekvens med tre sammenhengende rom, skumklosser, ramper og baller på gulvet.
  15(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'playroom', variant: 'tunnels', w: 58, h: 30, height: 4.4, fog: 0.22, bright: 1.15, name, ...opts });
    const mid = level.w >> 1;
    carve(level, [x0, cz - 6, x0 + 12, cz + 6], { ceil: 34, lamp: 5 });
    carve(level, [mid - 9, 4, mid + 9, level.h - 5], { ceil: 54, lamp: 6 });
    carve(level, [x1 - 12, cz - 6, x1, cz + 6], { ceil: 34, lamp: 5 });
    passage(level, [x0 + 13, cz - 2, mid - 10, cz + 2], 32);
    passage(level, [mid + 10, cz - 2, x1 - 13, cz + 2], 32);
    rimLeds(level, mid - 9, 3, mid + 9, level.h - 4, 5); // veggrutene rundt rommet
    for (const [ox, oz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
      put(level, { id: 'softblock', x: mid + ox, z: cz + oz, rot: 0 });
      put(level, { id: 'softpillar', x: mid + ox + 2, z: cz + oz, rot: 0 });
    }
    put(level, { id: 'softramp', x: mid, z: cz - 6, rot: 2 });
    put(level, { id: 'trampoline', x: mid, z: cz + 6, rot: 0 });
    for (let k = 0; k < 6; k++) put(level, { id: 'playball', x: mid - 5 + k * 2, z: cz + (k % 2 ? 3 : -3), rot: 0 });
    return level;
  },

  // 17 (backrooms:vast) – Søylekatedralen (erstatter sikksakk-broen): rett, monumental 9 m høy sal med doble søylerader og én opplyst skrivebordsøy.
  17(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'backrooms', variant: 'vast', w: 80, h: 32, height: 9.0, fog: 0.22, bright: 1.9, name, ...opts });
    carve(level, [x0, 3, x1, level.h - 4], { ceil: 90, lamp: 8 });
    const xs = [];
    for (let x = x0 + 6; x <= x1 - 6; x += 8) xs.push(x);
    pillars(level, xs, [cz - 7, cz + 7]);
    const cx = level.w >> 1;
    for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) {
      put(level, { id: 'desk', x: cx + dx, z: cz + dz, rot: dz < 0 ? 0 : 2 });
      put(level, { id: 'desklamp', x: cx + dx, z: cz + dz, rot: 0 });
      put(level, { id: 'woodenchair', x: cx + dx, z: cz + dz + (dz < 0 ? 2 : -2), rot: dz < 0 ? 2 : 0 });
    }
    trimHall(level, [x0, 3, x1, level.h - 4], { from: 6, ducts: [cz - 10, cz + 10] }); // bjelkene går over søylene
    return level;
  },

  // 23 (hotel:grand) – Hotellfløyen: marmorerte lobby med fontene → dempet spisesal → solbelyst salong med vinduer mot byen.
  23(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'hotel', variant: 'grand', w: 66, h: 32, height: 5.5, fog: 0.22, bright: 1.5, name, ...opts });
    const m1 = x0 + 16;
    const m2 = x1 - 16;
    carve(level, [x0, 5, m1, level.h - 6], { ceil: 55, finish: FINISH.TILES, lamp: 4 });
    carve(level, [m1 + 2, 4, m2 - 2, level.h - 5], { ceil: 48, lamp: 7 });
    carve(level, [m2, 1, x1, level.h - 2], { ceil: 46, lamp: 6 });
    passage(level, [m1 + 1, cz - 2, m1 + 1, cz + 2], 42);
    passage(level, [m2 - 1, cz - 2, m2 - 1, cz + 2], 42);
    cityWindows(level, 'N', m2 + 2, x1 - 2, 3);
    cityWindows(level, 'S', m2 + 2, x1 - 2, 3);
    basin(level, x0 + 8, cz, 2);
    put(level, { id: 'fountain', x: x0 + 8, z: cz, rot: 0 });
    put(level, { id: 'receptiondesk', x: x0 + 8, z: 7, rot: 0 });
    put(level, { id: 'cashier', x: x0 + 8, z: 6, rot: 0, still: true });
    put(level, { id: 'keyrack', x: x0 + 8, z: 5, rot: 0 }); // bak skranken
    for (const [id, x, z, rot] of [['luggagecart', x0 + 13, 8, 1], ['bellcart', x0 + 3, 8, 3], ['luggage', x0 + 14, 11, 1], ['classicsofa', x0 + 5, level.h - 8, 2], ['classicsofa', x0 + 11, level.h - 8, 2], ['rug', x0 + 8, level.h - 10, 0], ['pottedpalm', x0 + 1, level.h - 7, 0], ['pottedpalm', x0 + 15, level.h - 7, 0]]) put(level, { id, x, z, rot });
    for (let x = m1 + 5; x <= m2 - 5; x += 6) {
      put(level, { id: 'classictable', x, z: cz - 6, rot: 0 });
      put(level, { id: 'tablelamplit', x, z: cz - 6, rot: 0 });
      put(level, { id: 'classictable', x, z: cz + 6, rot: 0 });
      put(level, { id: 'tablelamplit', x, z: cz + 6, rot: 0 });
    }
    for (const dz of [-7, 7]) {
      put(level, { id: 'pottedpalm', x: m2 + 4, z: cz + dz, rot: 0 });
      put(level, { id: 'classicarmchair', x: m2 + 9, z: cz + dz, rot: dz < 0 ? 0 : 2 });
    }
    trimHall(level, [x0, 5, m1, level.h - 6], { step: 6, from: 6 });
    trimHall(level, [m1 + 2, 4, m2 - 2, level.h - 5], { step: 5, from: 2 });
    wallLamps(level, { step: 3, max: 34, x0, x1, tiled: true });
    return level;
  },

  // 25 (airport:classic) – Gate 14: innsjekking med køsperringer → lang vindushall med benkerader, avgangstavle og vakt ved gaten.
  25(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'airport', variant: 'classic', w: 68, h: 30, height: 6.2, fog: 0.22, bright: 1.15, name, ...opts });
    carve(level, [x0, 1, x1, level.h - 2], { ceil: 62, finish: FINISH.TILES, lamp: 7 });
    cityWindows(level, 'N', x0 + 4, x1 - 4, 3);
    cityWindows(level, 'S', x0 + 4, x1 - 4, 3);
    for (let z = 6; z <= level.h - 7; z += 6) put(level, { id: 'checkin', x: x0 + 5, z, rot: 1 });
    for (let x = x0 + 14; x <= x1 - 12; x += 7) {
      for (const dx of [-1, 2]) {
        put(level, { id: 'airportseats', x: x + dx, z: 5, rot: 2 });
        put(level, { id: 'airportseats', x: x + dx, z: level.h - 6, rot: 0 });
      }
    }
    put(level, { id: 'fids', x: x0 + 12, z: cz - 5, rot: 1 });
    put(level, { id: 'gatedesk', x: x1 - 6, z: cz - 5, rot: 1, v: 14 });
    put(level, { id: 'cashier', x: x1 - 5, z: cz - 3, rot: 1, still: true });
    put(level, { id: 'luggagecart', x: level.w >> 1, z: cz + 4, rot: 1 });
    for (const [x, v] of [[x0 + 10, 0], [level.w >> 1, 4], [x1 - 7, 6]]) put(level, { id: 'airsignhigh', x, z: cz, rot: 1, v });
    trimHall(level, [x0, 1, x1, level.h - 2], { from: 7, step: 7, ducts: [cz - 7, cz + 7] });
    return level;
  },

  // 31 (mall:afterhours) – Det stengte mattorget (brev 31): mørk sentergate → tomt mattorg med iskremkiosk, stolring, teppe og ferskenboks.
  31(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'mall', variant: 'afterhours', w: 60, h: 34, height: 6.5, fog: 0.26, bright: 1.05, name, ...opts });
    const cx = level.w >> 1;
    carve(level, [x0, cz - 4, cx - 12, cz + 4], { ceil: 42, finish: FINISH.RETAIL, lamp: 6 });
    carve(level, [cx - 11, 3, cx + 11, level.h - 4], { ceil: 65, finish: FINISH.RETAIL, lamp: 7 });
    carve(level, [cx + 12, cz - 4, x1, cz + 4], { ceil: 42, finish: FINISH.RETAIL, lamp: 6 });
    put(level, { id: 'icecream', x: cx - 7, z: 6, rot: 0 });
    put(level, { id: 'kiosk', x: cx + 7, z: 3, rot: 0 });
    put(level, { id: 'malldirectory', x: cx - 10, z: cz - 3, rot: 3 });
    put(level, { id: 'payphone', x: cx + 10, z: cz - 3, rot: 1 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * 4);
      const z = Math.round(cz + 3 + Math.sin(a) * 4);
      put(level, { id: 'woodenchair', x, z, rot: face(cx - x, cz + 3 - z) });
    }
    put(level, { id: 'blanket', x: cx, z: cz + 3, rot: 0 });
    put(level, { id: 'peachtin', x: cx + 1, z: cz + 3, rot: 0 });
    trimHall(level, [cx - 11, 3, cx + 11, level.h - 4], { step: 7, from: 1 });
    return level;
  },

  // 37 (airport:fog) – Tåkehallen: ankomsthallen med rullebånd, bagasjebånd og gater (gen/arrivals-hall.js).
  37: arrivalsHall,

  // 51 (supermarket:wholesale) – Engrosbutikken: lange ganger med fulle reoler, kjøl, frys og kasser (gen/market-hall.js).
  51: marketHall,
};
