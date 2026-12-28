// Sømløs gjennomgang gjennom den svarte rammen på lagerveggen i butikken (og tilbake fra Level 0),
// uten loading screen eller sort skjerm: Level 0 forhåndsbygges og kompileres i bakgrunnen mens man
// går i butikken, og når man tråkker inn i den synlige veggen innenfor rammen, glir man rett ut på
// den andre siden i én uavbrutt bevegelse (gen/noclip.js: enteredMark, portalExit).
import { markWall, againstMark, enteredMark, portalExit, noclipLook, noclipGrime } from '../gen/noclip.js';
import { NOCLIP_SEED } from '../gen/noclip-levels.js';
import { makeZone } from '../gen/zones.js';
import { groundAt } from '../core/heights.js';
import { playerSize } from '../gen/noclip-scale.js';
import { getTheme } from '../core/themes.js';
import { prepareZone, zoneWorld } from './zone-world.js';
import { zonePlanes } from './zone-clip.js';
import { placeInCity } from './zone-city.js';
import { compileFor } from './compile.js';
import { uploadTextures } from '../world/texture-strips.js';
import { quietMood } from './mood.js';
import { noteAchievements } from './achievements.js';
import { unpackSeen } from '../world/discover.js';

const ENTRY_MARGIN = 0.065; // m fra veggflaten (camera.near = 0.05): aldri klippet, men helt inne i veggen
const COOLDOWN = 0.5; // s etter overgang før man kan gå tilbake igjen
const PRELOAD_DELAY = 350; // ms etter at butikken er lastet før Level 0 varmes i bakgrunnen

export class NoclipPortal {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this._token = 0;
    this._timer = null;
    this._ready = null; // forhåndsbygget zone 0 (Level 0) klar til 1-frames bytte
    this._storeWorld = null; // butikkens 3D-verden holdt varm mens man er i Level 0
    this._cooldown = 0;
    this._hintCooldown = 0;
  }

  get v() { return this.noclip.ex.v; }

  /** Bygger og varmer Level 0 stille i bakgrunnen mens man går i butikken. */
  preload() {
    this._dropReady();
    clearTimeout(this._timer);
    const token = ++this._token;
    this._timer = setTimeout(() => this._prepare(token), PRELOAD_DELAY);
  }

  async _prepare(token) {
    const { zones, run } = this.noclip;
    if (!run || zones.active || token !== this._token) return;
    const req = zones._request(0);
    const made = await this._generate(req);
    if (!this.noclip.run || zones.active || token !== this._token) return;
    markWall(made.level);
    made.level.noclipOpen = true;
    const size = made.level.w * made.level.h;
    const zone = { ...made, world: null, offset: [0, 0], y: 0, planes: zonePlanes(), seen: unpackSeen(null, size) ?? new Uint8Array(size) };
    await prepareZone(this.v, [zone], 0);
    if (!this.noclip.run || zones.active || token !== this._token) return;
    zone.world = zoneWorld(this.v, [zone], 0);
    zone.world.setGrime?.(noclipGrime(1, NOCLIP_SEED));
    this._ready = zone;
    this.v.audio?.prepare?.(getTheme(made.level.theme));
    // Kompiler skyggeleggere og last opp teksturer i bakgrunnen så selve overgangen tar 1 bilde.
    compileFor(this.v, zone.world.group).then(() => {
      if (this._ready === zone && token === this._token) uploadTextures(this.v.renderer, zone.world.group);
    }).catch(() => {});
  }

  _generate(req) {
    const zones = this.noclip.zones;
    if (zones.worker === undefined) {
      try {
        zones.worker = new Worker(new URL('./zone-worker.js', import.meta.url), { type: 'module' });
        zones.worker.onmessage = ({ data }) => zones._arrived(data);
        zones.worker.onerror = () => (zones.worker = null);
      } catch {
        zones.worker = null;
      }
    }
    if (!zones.worker) return Promise.resolve(makeZone(req));
    return new Promise((resolve) => {
      const id = `portal:${this._token}`;
      const prev = zones.worker.onmessage;
      const onMsg = (e) => {
        if (e.data?.id !== id) return prev?.(e);
        zones.worker.onmessage = prev;
        resolve(e.data.zone ? { ...e.data.zone, prebuilt: e.data.prebuilt ?? null } : makeZone(req));
      };
      zones.worker.onmessage = onMsg;
      zones.worker.postMessage({ id, ...req });
    });
  }

  /** Hver ramme i butikken og på Level 0: hold veggen åpen innenfor rammen og kryss sømløst uten loading. */
  update(dt) {
    const { run, zones, camp } = this.noclip;
    if (!run) return;
    if (this._cooldown > 0) this._cooldown -= dt;
    if (this._hintCooldown > 0) this._hintCooldown -= dt;
    // Forlot man Level 0 og gikk videre til Level 1+, trengs ikke butikkverdenen i minnet lenger.
    if (zones.active && zones.c > 0 && this._storeWorld) this._dropStore();
    const level = this.v.walk.level;
    if (!level) return;
    const inStore = !zones.active;
    const atZero = zones.active && zones.c === 0;
    const open = inStore ? camp.has : atZero;
    level.noclipOpen = open;
    if (inStore && run.store) run.store.noclipOpen = open;
    const mark = (inStore || atZero) ? level.noclip : null;
    if (!mark) return;
    const w = this.v.walk.walker;
    if (!open) {
      if (this._hintCooldown <= 0 && againstMark(mark, w)) {
        camp.mayLeave();
        this._hintCooldown = 3.5;
      }
      return;
    }
    if (this._cooldown <= 0 && enteredMark(mark, w, ENTRY_MARGIN)) this.cross();
  }

  /** Krysser sømløst gjennom den svarte rammen (uten loading screen eller svart skjerm). */
  cross() {
    const { run, zones } = this.noclip;
    const mark = this.v.walk.level?.noclip;
    if (!run || !mark) return;
    const fromStore = !zones.active;
    if (fromStore && !this.noclip.camp.mayLeave()) return;
    this._cooldown = COOLDOWN;
    if (fromStore) this._enterLevel0(mark);
    else this._returnToStore(mark);
  }

  _enterLevel0(fromMark) {
    const { ex, zones, run, letters, intro } = this.noclip;
    const v = this.v;
    const w = v.walk.walker;
    // Hold butikkens verden klar mens man er i Level 0 (0 ms tilbake om man snur i rammen).
    if (v.world && v.world !== this._storeWorld) {
      this._dropStore();
      this._storeWorld = v.world;
      this._storeWorld.zone = true;
      v.scene.remove(this._storeWorld.group);
    }
    letters.reset();
    intro.finish();
    const first = this._takeReady();
    first.level.noclipOpen = true;
    const exit = portalExit(fromMark, first.level.noclip, w);
    zones.clear();
    zones.saved = {};
    v.renderer.localClippingEnabled = true;
    zones.token += 1;
    zones.active = true;
    zones.c = 0;
    zones.base = 0;
    zones.origin = exit.x;
    zones.seen.set(0, first.seen);
    zones.list[0] = first;
    quietMood(v, noclipLook(1, zones.cap));
    ex.depth = 1;
    v.walk.noLoops = true;
    v.scene.add(first.world.group);
    v.storeys.adopt(first.level, first.world);
    this._syncExplorer(first.level);
    this._placeWalker(first.level, exit, playerSize(1));
    placeInCity(zones.list, 0);
    zones._clip(first);
    zones._later();
    run.best = Math.max(run.best, 1);
    this.noclip._noteLevel();
    this.noclip._save(zones.resume);
    v.hud.title('YOU NOCLIPPED', 'Level 0 – keep walking');
    setTimeout(() => zones.active && v.hud.flash(v.walk.session?.touch ? 'Tap the map to make it big.' : 'Press M for the big map.', 4000), 5000);
  }

  _returnToStore(fromMark) {
    const { ex, zones, run, letters, ending } = this.noclip;
    const v = this.v;
    const w = v.walk.walker;
    const exit = portalExit(fromMark, run.store.noclip, w);
    run.store.noclipOpen = this.noclip.camp.has;
    ending.arrived = false;
    noteAchievements(v, { returnedFrom: run.best }, this.noclip._live());
    letters.reset();
    zones.clear();
    quietMood(v, 'normal');
    ex.depth = 0;
    ending.prepare(run.store);
    if (this._storeWorld) {
      const storeWorld = this._storeWorld;
      this._storeWorld = null;
      v.scene.add(storeWorld.group);
      v.storeys.adopt(run.store, storeWorld);
      storeWorld.zone = false; // eies igjen av storeys mens man er i butikken
      this._syncExplorer(run.store);
    } else {
      ex.arrive(run.store);
    }
    this._placeWalker(run.store, exit, 1);
    this.noclip._save(null);
    v.hud.title('THE STORE', 'Back where everything is normal');
    this.preload();
  }

  _takeReady() {
    if (this._ready?.world) {
      const zone = this._ready;
      this._ready = null;
      return zone;
    }
    const made = makeZone(this.noclip.zones._request(0));
    markWall(made.level);
    const size = made.level.w * made.level.h;
    const zone = { ...made, world: null, offset: [0, 0], y: 0, planes: zonePlanes(), seen: new Uint8Array(size) };
    zone.world = zoneWorld(this.v, [zone], 0);
    zone.world.setGrime?.(noclipGrime(1, NOCLIP_SEED));
    return zone;
  }

  _syncExplorer(level) {
    const { ex } = this.noclip;
    ex.stats.leaving(this.v.walk.walker);
    ex.blackout = ex._newBlackout();
    ex.scary.reset(true);
    ex.shifts.reset();
    ex.windowGhost.reset();
    ex.tapes.clear();
    ex.found = ex.total = 0;
    this.v.walk.level.noclipOpen = Boolean(level.noclipOpen);
  }

  _placeWalker(level, exit, size) {
    const w = this.v.walk.walker;
    w.x = exit.x;
    w.z = exit.z;
    w.yaw = exit.a;
    w.pitch = exit.pitch;
    w.vx = exit.vx;
    w.vz = exit.vz;
    w.vy = 0;
    w.size = w.scale = size;
    w.floorY = groundAt(level, w.x, w.z);
    w.visited = new Uint8Array(level.w * level.h);
    w.applyToCamera(this.v.camera);
  }

  _dropReady() {
    const w = this._ready?.world;
    this._ready = null;
    if (!w) return;
    this.v.scene.remove(w.group);
    w.dispose();
  }

  _dropStore() {
    const w = this._storeWorld;
    this._storeWorld = null;
    if (!w || w === this.v.world) return;
    this.v.scene.remove(w.group);
    w.dispose();
  }

  clear() {
    clearTimeout(this._timer);
    this._token += 1;
    this._dropReady();
    this._dropStore();
    this._cooldown = 0;
    this._hintCooldown = 0;
  }
}
