// Det man kan se hvis man blir værende i Pool Day (core/pool-wonders.js bestemmer når): nordlyset, stjerneskuddene og lykta i utsikten
// (setAlpineWonders, world/landscape-alpine.js), bjørnen som rusler forbi om dagen (world/alpine-bear.js; ser man den, telles det:
// view3d/pool-keep.js sawBear), og dampen over det øvre bassenget når det er kaldt ute (world/pool-steam.js).
import * as THREE from 'three';
import { auroraAt, meteorAt, lanternAt, bearAt, skierAt } from '../core/pool-wonders.js';
import { CYCLE } from '../core/day-arc.js';
import { createBearCard } from '../world/alpine-bear.js';
import { ALPINE } from '../world/alpine-shader.js';
import { setAlpineWonders } from '../world/landscape-alpine.js';
import { createPoolSteam } from '../world/pool-steam.js';
import { CONTROLS } from './pool-controls.js';

export class PoolWonders {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.steam = null;
    this.bear = null; // kortet med bjørnen, lages første gang den kommer
    this.watched = 0; // sekunder man har sett på bjørnen denne gangen
  }

  /** Verdenen som vises (ny når den bygges om). */
  attach(world, basin) {
    this.steam?.dispose();
    this.steam = createPoolSteam(basin);
    world.group.add(this.steam.group);
  }

  /** Hver ramme: t er klokka (s), day fra core/day-arc.js dayAt, parts fra view3d/pool-day.js. */
  update(t, day, parts, dt = 0) {
    const desk = this.run.controls?.state;
    const snow = CONTROLS.SNOW[desk?.snow ?? 0];
    const clear = snow.density === 0;
    const lamp = lanternAt(t);
    const lantern = lamp && { ...lamp, on: Math.min(1, lamp.p * 12, (1 - lamp.p) * 12) };
    // Om dagen: skiløperen (ikke i tett snøvær) og stolheisen som går; røyk fra pipene, mest når det er kaldt og hyttene er tent.
    const skier = snow.density <= 0.25 ? skierAt(t) : null;
    const lift = { on: 1, running: day.daylight > 0.35 ? 1 : 0 };
    const smoke = Math.min(1, 0.35 + day.cabins * 0.65);
    const wonders = { aurora: auroraAt(t, clear), meteor: meteorAt(t, clear), lantern, bear: this._bear(t, snow, dt), skier, lift, smoke };
    for (const m of parts.alpine) setAlpineWonders(m, wonders);
    // Dampen: mest når det er kaldt ute (kveld, natt, snø), litt mer med boblene på.
    const jets = desk?.jets ?? 0;
    const cold = Math.min(1, day.night * 0.8 + (1 - day.daylight) * 0.3 + snow.density * 0.5);
    const amount = Math.min(1, cold + (jets === 1 || jets === 3 ? 0.25 : 0));
    const { basin } = this.run.run.level.poolDay;
    const light = parts.sample((basin.x0 + basin.x1 + 1) / 2, basin.water + 0.5, (basin.z0 + basin.z1 + 1) / 2);
    this.steam?.update(this.run.ex.v.time, amount, light);
  }

  /** Bjørnen nå: tegnet inn i kortet (gåingen), og om man ser på den. null når den ikke er der (eller kortet ikke er klart ennå). */
  _bear(t, snow, dt) {
    const b = bearAt(t);
    if (!b) {
      this.watched = 0;
      return null;
    }
    this.bear ??= createBearCard();
    if (!this.bear.render(this.run.ex.v.renderer, b.walked)) return null;
    this._watch(b, snow, dt, Math.floor(t / CYCLE));
    return { x: b.x, z: b.z, flip: b.dir > 0, card: this.bear }; // teksturen har hodet mot høyre: der går den mot −x (world/alpine-shader.js)
  }

  /** Ser man ut på bjørnen (innenfor ~18° av blikket, gjennom glasset mot nord, ikke i storm) et par sekunder, er den sett (én gang per dag). */
  _watch(b, snow, dt, day) {
    const camera = this.run.ex.v.camera;
    const y = ALPINE.GROUND + ALPINE.SLOPE * Math.max(0, b.z - ALPINE.RISE) + 0.6;
    const to = new THREE.Vector3(-b.x, y, -b.z).sub(camera.position); // utenfor glasset mot nord: x = −verdens x, z = −verdens z
    const look = camera.getWorldDirection(new THREE.Vector3());
    const seen = camera.position.z > 0.3 && snow.haze < 0.5 && look.dot(to.normalize()) > Math.cos(0.32);
    this.watched = seen ? this.watched + dt : 0;
    if (this.watched < 1.5 || this.counted === day) return;
    this.counted = day;
    this.run.keep.sawBear();
  }

  stop() {
    this.steam?.dispose();
    this.steam = null;
    this.bear?.dispose();
    this.bear = null;
  }
}
