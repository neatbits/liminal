// Betongbyen i et av utsiktsnivåene i Noclip (gen/noclip-overlooks.js), bygget med gen/overlook-city.js. Ren logikk. (Byen i nivå 39 flyr
// man over: gen/flight.js.)
//   79 (garage:sublevel) – Mellomrommet mellom rom (brev 79): en trang, mørk kløft mellom høye blokker med få tente vinduer,
//      gangbroer i tre høyder, og en bastion ut fra broen der man ser ned på én opplyst pult på taket av en lav blokk.
import { LIGHT } from '../core/level.js';
import { buildOverlook, safeAdd, facing } from './overlook-kit.js';
import { concreteCity, platform, stairs } from './overlook-city.js';

const add = (level, list) => list.forEach(([id, x, z, dx, dz, extra]) => safeAdd(level, { id, x, z, rot: facing(dx, dz), ...extra }));

export const OVERLOOK_CITY = {
  79(rand, name, opts) {
    const { level } = buildOverlook({
      theme: 'garage', variant: 'sublevel', shape: 'bridge', w: 86, h: 52, floor: 6.5, height: 20,
      fog: 0.5, bright: 1.15, hang: 3.4, hallLamp: 9, ...opts, name,
    });
    const base = 65;
    const top = base + 25;
    concreteCity(level, { lit: 9, seed: 79 })
      .tower({ x0: 12, z0: 3, x1: 20, z1: 19, top: 140, upper: { inset: 2, top: 175 }, style: 0, core: 'S', door: 118, roof: [[2, 3, 2]] })
      .tower({ x0: 24, z0: 4, x1: 30, z1: 20, top: 175, style: 2, core: 'E', door: 113, roof: [[3, 9, 0]] })
      .tower({ x0: 34, z0: 4, x1: 42, z1: 20, top: 130, upper: { inset: 2, top: 165 }, style: 1, core: 'W', door: 113, roof: [[1, 6, 1]] })
      .tower({ x0: 46, z0: 5, x1: 54, z1: 19, top: 150, style: 0, roof: [[3, 4, 0]] })
      .tower({ x0: 58, z0: 3, x1: 66, z1: 19, top: 170, style: 2, core: 'S', door: 153, roof: [[4, 8, 2]] })
      .tower({ x0: 70, z0: 6, x1: 74, z1: 20, top: 120, style: 1, faces: 'NSW' })
      .tower({ x0: 12, z0: 30, x1: 20, z1: 46, top: 150, style: 1, core: 'N', door: 118, roof: [[2, 6, 1]] })
      .tower({ x0: 24, z0: 31, x1: 32, z1: 47, top: 135, upper: { inset: 2, top: 172 }, style: 0, roof: [[2, 5, 0]] })
      .tower({ x0: 38, z0: 40, x1: 46, z1: 46, top: 45, style: 1, faces: 'NEW' })
      .tower({ x0: 50, z0: 33, x1: 54, z1: 45, top: 110, style: 2 })
      .tower({ x0: 58, z0: 30, x1: 66, z1: 46, top: 165, style: 1, core: 'N', door: 153, roof: [[3, 9, 1]] })
      .tower({ x0: 70, z0: 31, x1: 74, z1: 45, top: 135, style: 0, faces: 'NSW' })
      .backdrop('N', [[11, 23, 155, 2], [24, 32, 170, 0], [33, 45, 140, 1], [46, 56, 165, 2], [57, 69, 150, 0], [70, 74, 135, 1]])
      .backdrop('S', [[11, 21, 150, 1], [22, 34, 170, 2], [35, 49, 145, 0], [50, 60, 165, 1], [61, 73, 140, 2]])
      .skybridge(15, 20, 17, 29, 120)
      .skybridge(31, 11, 33, 13, 115)
      .skybridge(61, 20, 63, 29, 155)
      .finish();

    // Bastionen: en trapp ned fra broen mot sør (opp mot plattformen) og en plattform over kløften.
    stairs(level, 40, 27, 44, 31, 2, base, top);
    platform(level, 37, 32, 47, 37, top, 5);
    add(level, [['streetlamp', 37, 37, 0, 1], ['streetlamp', 47, 37, 0, 1], ['gardenbench', 42, 36, 0, 1]]);
    // Nede på taket av den lave blokken: én pult i det eneste lyset (brev 79).
    for (let z = 39; z <= 47; z++) for (let x = 37; x <= 47; x++) level.lights[z * level.w + x] = 0;
    level.lights[43 * level.w + 42] = LIGHT.ON;
    add(level, [['desk', 42, 43, 0, 1], ['desklamp', 42, 43, 0, 1], ['woodenchair', 42, 44, 0, -1]]);
    // Kløften: parkerte biler og få lykter.
    add(level, [
      ['lotlamp', 22, 22, 0, 1], ['lotlamp', 56, 28, 0, 1], ['lotlamp', 68, 22, 0, 1],
      ['smallcar', 26, 22, 1, 0], ['coveredcar', 50, 22, 1, 0], ['sedan', 30, 28, -1, 0], ['coveredcar', 70, 28, -1, 0],
      ['trashcan', 45, 21, 0, 1], ['busshelter', 36, 22, 0, 1],
    ]);
    return level;
  },
};
