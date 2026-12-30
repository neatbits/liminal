// Sømløs énveis gjennomgang gjennom den svarte rammen på lagerveggen i butikken inn i Level 0,
// uten loading screen eller sort skjerm: Level 0 forhåndsbygges og kompileres i bakgrunnen mens man
// går i butikken, og når man tråkker inn i den synlige veggen innenfor rammen, glir man rett inn i
// første nivå – uten noen vei tilbake til butikken.
import { againstMark, enteredMark, noclipLook, noclipGrime } from '../gen/noclip.js';
import { NOCLIP_SEED } from '../gen/noclip-levels.js';
import { makeZone } from '../gen/zones.js';
import { groundAt } from '../core/heights.js';
import { playerSize } from '../gen/noclip-scale.js';
import { getTheme } from '../core/themes.js';
import { prepareZone, zoneWorld } from './zone-world.js';
import { zonePlanes } from './zone-clip.js';
import { placeInCity } from './zone-city.js';
import { compileFor, warmStart } from './compile.js';
import { warmCommonAudio } from './shader-warm.js';
import { warmCommonModels } from '../world/model-warm.js';
import { uploadTextures } from '../world/texture-strips.js';
import { quietMood } from './mood.js';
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
    this._cooldown = 0;
    this._hintCooldown = 0;
  }

  get v() { return this.noclip.ex.v; }

  /** Bygger og varmer Level 0 stille i bakgrunnen mens man går i butikken. */
  preload(delay = PRELOAD_DELAY) {
    this._dropReady();
    clearTimeout(this._timer);
    const token = ++this._token;
    this._timer = setTimeout(() => this._prepare(token), delay);
  }

  async _prepare(token) {
    const { zones, run } = this.noclip;
    if (!run || zones.active || token !== this._token) return;
    const req = zones._request(0);
    const made = await this._generate(req);
    if (!this.noclip.run || zones.active || token !== this._token) return;
    const size = made.level.w * made.level.h;
    const zone = { ...made, world: null, offset: [0, 0], y: 0, planes: zonePlanes(), seen: unpackSeen(null, size) ?? new Uint8Array(size) };
    await prepareZone(this.v, [zone], 0);
    if (!this.noclip.run || zones.active || token !== this._token) return;
    zone.world = zoneWorld(this.v, [zone], 0);
    zone.world.setGrime?.(noclipGrime(1, NOCLIP_SEED));
    this._ready = zone;
    this.v.audio?.prepare?.(getTheme(made.level.theme), made.level);
    // Kompiler skyggeleggere (inkl. krittavler) og last opp teksturer i bakgrunnen så selve overgangen tar 1 bilde.
    warmStart(this.v, zone.world);
    warmCommonAudio(this.v.audio);
    compileFor(this.v, zone.world.group).then(() => {
      if (this._ready === zone && token === this._token) {
        uploadTextures(this.v.renderer, zone.world.group);
        warmCommonModels({ stop: () => !this.noclip.run });
      }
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

  /** Hver ramme i butikken: hold veggen åpen innenfor rammen og kryss sømløst én vei inn i Level 0. */
  update(dt) {
    const { run, zones, camp } = this.noclip;
    if (!run || zones.active) return;
    if (this._cooldown > 0) this._cooldown -= dt;
    if (this._hintCooldown > 0) this._hintCooldown -= dt;
    const level = this.v.walk.level;
    if (!level) return;
    const open = camp.has;
    level.noclipOpen = open;
    if (run.store) run.store.noclipOpen = open;
    const mark = level.noclip;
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

  /** Krysser sømløst én vei gjennom den svarte rammen fra butikken inn i Level 0. */
  cross() {
    const { run, zones } = this.noclip;
    if (!run || zones.active) return;
    const mark = this.v.walk.level?.noclip;
    if (!mark || !this.noclip.camp.mayLeave()) return;
    this._cooldown = COOLDOWN;
    this._enterLevel0();
  }

  _enterLevel0() {
    const { ex, zones, run, letters, intro } = this.noclip;
    const v = this.v;
    const w = v.walk.walker;
    letters.reset();
    intro.finish();
    const first = this._takeReady();
    const sp = first.level.spawn;
    const exit = { x: sp.x, z: sp.z, a: sp.a ?? 0, pitch: w.pitch, vx: 0, vz: 0 };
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

  _takeReady() {
    if (this._ready?.world) {
      const zone = this._ready;
      this._ready = null;
      return zone;
    }
    const made = makeZone(this.noclip.zones._request(0));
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

  clear() {
    clearTimeout(this._timer);
    this._token += 1;
    this._dropReady();
    this._cooldown = 0;
    this._hintCooldown = 0;
  }
}
