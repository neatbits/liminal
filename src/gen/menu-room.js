// Utsikten bak hovedmenyen: en høy balkong i betongbyen i gyllen time, med tårnene, de opplyste
// 3D-vinduene og disige bykløfter utover mot høyre (menyen ligger til venstre). Fast oppsett, så
// den ser lik ut hver gang. Ren logikk.
import { LIGHT } from '../core/level.js';
import { airLevel, room, opening, deck, put, slabUnder, KIT } from './city-kit.js';

const [W, H] = [48, 36];
const FLOOR = 20; // dm (2,0 m over balkongens base; gatene ligger 62 m under)
const ROOF = 64; // dm
const HALL = [6, 12, 16, 24]; // overbygd betonggalleri bak kameraet
const DECK = [17, 12, 34, 24]; // åpen balkong ut mot byen
const SWING = 110; // sekunder frem og tilbake langs balkongen
const START = 18.5;
const REACH = 5.5;

export function menuRoom() {
  const level = airLevel('concrete', [W, H], ROOF / 10, 'Main menu');
  room(level, HALL, { floor: FLOOR, ceil: ROOF, step: 0 });
  opening(level, [HALL[2], 14, HALL[2], 22], FLOOR, ROOF);
  deck(level, DECK, FLOOR);

  // Fire blafrende taklamper i ulike grupper i galleriet bak kameraet (driver --menu-light subtilt).
  for (const [x, z] of [[8, 14], [11, 17], [14, 20], [10, 22]]) {
    level.lights[z * W + x] = LIGHT.FLICKER;
  }

  // En ensom benk og lykter langs balkongkanten i forgrunnen.
  put(level, 'gardenbench', 24, 14, 2);
  put(level, 'snowlamp', 20, 13, 0);
  put(level, 'snowlamp', 31, 13, 0);
  put(level, 'snowlamp', 31, 23, 0);

  // Tårn og kløfter rett utenfor balkongen så silhuettene rammer inn menybildet.
  const blocks = [
    slabUnder(DECK),
    [40, KIT.GROUND, -8, 62, 54, 16, 0],
    [48, KIT.GROUND, 24, 74, 68, 52, 0],
    [16, KIT.GROUND, -26, 38, 46, -2, 0],
    [82, KIT.GROUND, 4, 114, 86, 40, 0],
    [68, KIT.GROUND, -36, 98, 64, -6, 0],
    // Høy gangbro mellom tårnene i mellomgrunnen.
    [62, 18, 8, 82, 21.5, 13, 2],
  ];

  level.sky = 'golden';
  level.fog = 0.34;
  level.bright = 1.05;
  level.flight = {
    floor: FLOOR / 10,
    roof: ROOF / 10,
    ground: KIT.GROUND,
    halls: [HALL],
    blocks,
    reach: 420,
    keep: [[HALL[0] - 2, HALL[1] - 2, DECK[2] + 4, DECK[3] + 4]],
  };
  level.spawn = { x: START, z: 18, a: -Math.PI / 2 };
  return level;
}

/**
 * Kameraet: glir sakte langs balkongen ut mot betongbyen og følger musa mykt.
 * Bykløften og tårnene fyller høyre side av bildet, siden hovedmenyen står til venstre.
 * @param px, py musa, -1..1 @param turn ekstra dreining (undermenyene)
 */
export function menuShot(t, px = 0, py = 0, turn = 0) {
  const along = (1 - Math.cos((t * 2 * Math.PI) / SWING)) / 2;
  return {
    x: START + along * REACH,
    y: FLOOR / 10 + 1.65 + Math.sin(t * 0.35) * 0.015,
    z: 18.2 + Math.sin(t * 0.11) * 0.45 + px * 0.25,
    yaw: -Math.PI / 2 + 0.22 + Math.sin(t * 0.06) * 0.04 - px * 0.06 + turn,
    pitch: -0.04 + Math.sin(t * 0.09) * 0.012 - py * 0.035,
  };
}
