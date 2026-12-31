// Områdene i Noclip (gen/zones.js): én sammenhengende verden der naboene før og etter er bygget
// og klippet til sin side av skjøtene (world/clip.js). Neste område lages i bakgrunnen (zone-worker.js)
// og tvinges frem i god tid før døråpningen så hele neste nivå synes før man går inn.
import { prepareZone, zoneWorld, warmLookahead } from './zone-world.js';
import { showZone, hurry } from './zone-show.js';
import { makeZone, zoneOffset, seamWest, seamEast } from '../gen/zones.js';
import { clipZone, zonePlanes, showNeighbours } from './zone-clip.js';
import { noclipMood, noclipLook, noclipGrime } from '../gen/noclip.js';
import { NOCLIP_SEED, LAST_LEVEL } from '../gen/noclip-levels.js';
import { activeTint, tintFactor } from '../core/tints.js';
import { quietMood } from './mood.js';
import { getTheme } from '../core/themes.js';
import { yawFromDir } from '../core/spawn.js';
import { packSeen, unpackSeen } from '../world/discover.js';
import { playerSize } from '../gen/noclip-scale.js';
import { placeInCity, refreshCities } from './zone-city.js';
import { shiftZones } from './zone-shift.js';
import { ZoneSights } from './zone-sight.js';
import { ZonePortals } from './zone-portal.js';
import { ZoneTextures } from './zone-textures.js';
import { warmStart } from './compile.js';

const KEEP = 1; // så mange områder før og etter som holdes bygget
const LATER = 250; // ms etter et bytte før neste område bygges i bakgrunnen (lar selve skjøt-overgangen lande helt rolig)
const DROP_DELAY = 1800; // ms før gamle områder (> KEEP) frigjøres, ett om gangen
const HURRY = 3.5; // m fra skjøten: bare nødfall helt ved døråpningen om bakgrunnsbyggingen ikke er ferdig

export class Zones {
  constructor(viewer) {
    this.v = viewer;
    this.list = []; // { level, entry, exit, world, offset: [x, z], planes }
    this.c = 0; // området man er i
    this.shifted = 0; // m vestover alt er flyttet (avstanden fra der man kom inn)
    this.base = this.origin = 0; // se distance
    this.active = false;
    this.pending = new Set(); // områder som lages i bakgrunnen
    this.meshing = new Set(); // områder der bare flatene lages i bakgrunnen (de var kastet)
    this.worker = undefined; // lages første gang; null når den ikke virker
    this.token = 0; // ny for hver tur: svar fra bakgrunnen til en tur som er slutt, gjelder ikke
    this.cap = undefined; // den verste stemningen turen får (valgt før turen, gen/noclip.js noclipMood)
    this.seen = new Map(); // område → det man har sett på kartet (world/discover.js), også for områder som er kastet
    this.sights = new ZoneSights(viewer, this); // naboene bak veggene tegnes ikke
    this.portals = new ZonePortals(); // stencil-portaler i døråpningene: nabonivåer kan kun synes gjennom skjøtåpningen
    this.textures = new ZoneTextures(); // de ingen område bruker lenger, tas bort fra skjermkortet
    this.saved = {}; // det man hadde sett da turen ble lagret (resume.maps), leses inn når området lages
  }

  get zone() { return this.list[this.c]; }

  /** Avstanden innover fra veggen i butikken, i meter (base: der man fortsatte fra, origin: x der man begynte). */
  get distance() {
    return Math.max(0, this.base + this.shifted + this.v.walk.walker.x - this.origin);
  }

  /** Der man kan fortsette fra (gen/noclip.js, noclipResume): inngangen til området man er i, og det man har sett på kartet. */
  get resume() {
    const zone = this.zone;
    if (!this.active || !zone) return null;
    const at = this.c ? this.base + this.shifted + ENTRY_X - this.origin : 0;
    const maps = {};
    for (const [i, seen] of this.seen) {
      const text = packSeen(seen);
      if (text) maps[i] = text;
    }
    return { zone: this.c, distance: Math.max(0, Math.round(at)), maps };
  }

  /**
   * Fra butikken: det første området (Level 0) med en firkant tilbake – eller, med resume, rett inn ved inngangen til
   * området man var i sist (alt er likt: nivåene er faste). Kalles mens skjermen er svart.
   */
  begin(explorer, resume = null) {
    const v = this.v;
    this.clear();
    this.saved = resume?.maps ?? {}; // en ny tur: tomt kart
    v.renderer.localClippingEnabled = true;
    this.token += 1;
    this.active = true;
    const i = Math.min(resume?.zone ?? 0, LAST_LEVEL - 1);
    const first = this._make(i);
    if (i) first.level.spawn = { x: ENTRY_X, z: first.entry + 1.5, a: yawFromDir(1, 0) };
    this.c = i;
    this.base = i ? resume.distance : 0;
    this.origin = first.level.spawn.x;
    quietMood(v, noclipLook(i + 1, this.cap)); // Nightmare fra nivå 21 (gen/noclip.js)
    explorer.depth = i + 1;
    v.walk.noLoops = true;
    explorer.arrive(first.level);
    const w = v.walk.walker;
    w.size = w.scale = playerSize(i + 1); // liten på noen nivåer (gen/noclip-scale.js)
    first.world = v.world;
    first.world.zone = true;
    first.world.setGrime?.(noclipGrime(i + 1, NOCLIP_SEED)); // skitne nivåer først dypt inne (gen/noclip.js)
    first.offset = [0, 0];
    first.y = 0;
    warmStart(v, first.world); // skyggeleggerne og himmelen, mens skjermen er svart (view3d/compile.js)
    placeInCity(this.list, i); // byen rundt (view3d/zone-city.js): det første området står i origo, som byen viewer bygde
    this._clip(first);
    this._settle(); // start forhåndsbygging av c+1 med én gang mens lasteskjermen vises
  }

  /** Det området i lages fra (gen/zones.js makeZone): nivået, stemningen og brevet som hører til, og om det er tatt (view3d/letters.js). */
  _request(i) {
    return { index: i, mood: noclipMood(i + 1, this.cap), ...(this.letterFor?.(i) ?? { letter: null }), camp: this.campFor?.(i) ?? null }; // camp: leiren som står der (view3d/noclip-camp.js)
  }

  _store(i, made) {
    const zone = { ...made, world: null, offset: null, planes: zonePlanes() };
    // Kartet (view3d/minimap.js): det man har sett her før på turen, eller da den ble lagret.
    const size = zone.level.w * zone.level.h;
    zone.seen = this.seen.get(i) ?? unpackSeen(this.saved[i], size) ?? new Uint8Array(size);
    this.seen.set(i, zone.seen);
    this.list[i] = zone;
    refreshCities(this.list, i); // byen rundt naboene (view3d/zone-city.js)
    return zone;
  }

  /** Her og nå (det første området, eller når man kom fram før bakgrunnen var ferdig). */
  _make(i) {
    this.pending.delete(i);
    return this._store(i, makeZone(this._request(i)));
  }

  /** I bakgrunnen; mesh: false henter bare planløsningen (~10 ms) så naboen kan bygges uten å vente på 3D-flatene. */
  _ask(i, mesh = true) {
    if (i < 0 || i > LAST_LEVEL || this.list[i] || this.pending.has(i)) return; // LAST_LEVEL: butikken (gen/end-store.js)
    if (this.worker === undefined) {
      try {
        this.worker = new Worker(new URL('./zone-worker.js', import.meta.url), { type: 'module' });
        this.worker.onmessage = ({ data }) => this._arrived(data);
        this.worker.onerror = () => (this.worker = null);
      } catch {
        this.worker = null;
      }
    }
    if (!this.worker) return void this._make(i);
    this.pending.add(i);
    this.worker.postMessage({ id: `${this.token}:${i}`, mesh, ...this._request(i) });
  }

  _arrived({ id, zone, prebuilt, error }) {
    const [token, index, kind] = id.split(':');
    const i = Number(index);
    if (!this.active || Number(token) !== this.token) return;
    if (kind === 'm') { // bare flatene til et område man går tilbake til eller c+2 som ble forhåndslaget
      if (!this.meshing.delete(i) || !this.list[i]) return;
      this.list[i].prebuilt = prebuilt ?? null;
      if (Math.abs(i - this.c) <= KEEP) this._build(i, false, true);
      else if (i === this.c + KEEP + 1) warmLookahead(this.v, this.list[i]);
      return;
    }
    if (!this.pending.has(i)) return;
    this.pending.delete(i);
    if (error || !zone) return void this._make(i);
    this._store(i, zone).prebuilt = prebuilt ?? null;
    if (Math.abs(i - this.c) <= KEEP) setTimeout(() => this.active && this.v.audio.prepare(getTheme(zone.level.theme), zone.level), 200);
    if (i + 1 <= this.c + KEEP + 1) this._ask(i + 1, Math.abs(i + 1 - this.c) <= KEEP); // c+2: bare planløsning først
    for (const j of [i - 1, i]) if (Math.abs(j - this.c) <= KEEP) this._build(j, false, j === i && prebuilt !== null);
    if (!prebuilt && i === this.c + KEEP + 1 && this.worker) this._askMeshes(i); // c+2-flatene bakes stille etterpå
  }

  /** Flatene til et område som er laget før (og kastet): lages i bakgrunnen igjen. */
  _askMeshes(i) {
    if (this.meshing.has(i)) return;
    this.meshing.add(i);
    this.worker.postMessage({ id: `${this.token}:${i}:m`, level: this.list[i].level });
  }

  /** Bygger område i ved siden av naboen. now: nær skjøten – bygg med én gang. ready: svaret fra worker er klart. */
  _build(i, now = false, ready = false) {
    if (i < 0 || i > LAST_LEVEL || this.list[i]?.world) return;
    if (!this.list[i] && !now) return void this._ask(i);
    const zone = this.list[i] ?? this._make(i);
    if (!zone.prebuilt && !now && !ready && this.worker) return void this._askMeshes(i);
    if (now) { zone.warming = false; return void this._assemble(zone, i, true); }
    if (zone.warming) return;
    // Teksturene og byen rundt lages i bakgrunnen først (view3d/zone-world.js), så settes 3D-en sammen.
    zone.warming = true;
    const token = this.token;
    const alive = () => this.active && this.token === token && this.list[i] === zone && Math.abs(i - this.c) <= KEEP;
    prepareZone(this.v, this.list, i, alive).then(() => {
      zone.warming = false;
      if (alive() && !zone.world) this._assemble(zone, i, false);
    });
  }

  _assemble(zone, i, now) {
    const v = this.v;
    const next = this.list[i + 1];
    const prev = this.list[i - 1];
    if (prev?.offset) [zone.offset, zone.y] = [add(prev.offset, zoneOffset(prev, zone)), prev.y + (prev.lift ?? 0)];
    else if (next?.offset) [zone.offset, zone.y] = [sub(next.offset, zoneOffset(zone, next)), next.y - (zone.lift ?? 0)];
    else return;
    zone.world = zoneWorld(v, this.list, i);
    this._clip(zone);
    showZone(v, zone, now); // inn i scenen uten hakk (view3d/zone-show.js)
  }

  /** Klippingen og bakken utenfor (view3d/zone-clip.js): avhenger av hvor man står. */
  _clip(zone) {
    clipZone(zone, this.list.indexOf(zone), this.zone, this.c);
  }

  _later() {
    clearTimeout(this._timer);
    clearTimeout(this._dropTimer);
    this._timer = setTimeout(() => this.active && this._settle(), LATER);
    this._dropTimer = setTimeout(() => this.active && this._dropNext(), DROP_DELAY);
  }

  /** Naboene bygges i bakgrunnen (c+1 prioriteres først; gamle områder frigjøres separat i _dropNext). */
  _settle() {
    if (this.c + 1 <= LAST_LEVEL) this._build(this.c + 1);
    for (const i of [this.c - KEEP - 1, this.c + KEEP + 1]) this._ask(i, false);
    for (let i = this.c - KEEP; i <= this.c + KEEP; i++) if (i !== this.c + 1) this._build(i);
    const far = this.c + KEEP + 1;
    if (this.worker && this.list[far] && !this.list[far].world && !this.list[far].prebuilt) this._askMeshes(far);
  }

  /** Frigjør ett gammelt område (> KEEP unna) per steg så GPU-opprydding ikke lager ett langt bilde. */
  _dropNext() {
    const stale = this.list.find((zone, i) => zone?.world && Math.abs(i - this.c) > KEEP);
    if (stale) this._drop(stale);
    else if (!this.textures.step(this.list, this.v.scene)) return;
    this._dropTimer = setTimeout(() => this.active && this._dropNext(), 250);
  }

  _drop(zone) {
    if (!zone?.world) return; // listen har hull når man fortsatte en tur langt inne (områdene før er ikke laget)
    this.v.scene.remove(zone.world.group);
    this.sights.drop(zone);
    this.textures.leave(zone.world);
    zone.world.dispose();
    zone.world = null;
    zone.clipped = false;
  }

  /** Hver ramme: naboene får lys og strøm, og krysser man en skjøt, bytter man område. */
  update(dt, depthChanged) {
    if (!this.active) return;
    const v = this.v;
    this.list.forEach((zone, i) => {
      if (!zone.world || i === this.c) return;
      zone.world.setPower(v.walk.power ?? 1);
      zone.world.setTint(tintFactor(activeTint(v.settings.light, zone.level), v.time, zone.world.field.color).map((t, k) => t * (zone.world.skyLight?.[k] ?? 1)));
      zone.world.update(v.time, v.flicker.values, v.camera);
    });
    const { x, z, yaw } = v.walk.walker;
    const zone = this.zone;
    showNeighbours(this.list, this.c, x, z, yaw, v.camera.position.y); // i et landskap / over byen: bare fra skuret eller inne i hallene (view3d/zone-clip.js)
    if (v.walk.plane?.active) return; // i flyet (Noclip 39): flyet kan være langt forbi skjøtene, men man bytter bare område til fots
    // Helt ved skjøten (innen HURRY m): bare nødfall hvis bakgrunnsbyggingen ikke er ferdig ennå.
    const ahead = !zone.last && x > seamEast(zone.level) - HURRY ? 1 : zone.entry !== null && !zone.noReturn && x < seamWest() + HURRY ? -1 : 0;
    if (ahead) {
      const idx = this.c + ahead, target = this.list[idx];
      if (!target?.world) { if (!target?.warming && !this.meshing.has(idx) && !this.pending.has(idx)) this._build(idx, false); }
      else if (!target.world.group.parent || target.reveal) hurry(v, target);
    }
    if (!v.walk.sea?.active) {
      if (!zone.last && x > seamEast(zone.level)) this._cross(1, depthChanged);
      else if (zone.entry !== null && !zone.noReturn && x < seamWest()) this._cross(-1, depthChanged); // døren gikk igjen bak deg
    }
  }

  _cross(d, depthChanged) {
    const v = this.v, i = this.c + d;
    if (!this.list[i]?.world) this._build(i, true);
    const to = this.list[i];
    if (!to?.world) return;
    hurry(v, to);
    const [dx, dz] = to.offset, dy = to.y ?? 0;
    shiftZones(v, this.list, [dx, dy, dz]);
    this.list[this.c]?.world?.water?.setQuality(false); // forrige bassengnivå skal ikke lenger speile hele scenen hver ramme
    this.shifted += dx; this.c = i;
    for (const zone of this.list) if (zone?.world) this._clip(zone);
    v.lookEase.easing = true;
    quietMood(v, noclipLook(i + 1, this.cap));
    v.walk.walker.size = playerSize(i + 1);
    v.storeys.adopt(to.level, to.world);
    v.lookEase.easing = false;
    depthChanged(i + 1);
    this._later();
  }

  /** Alle områdene kastes (ut av modusen, eller tilbake til butikken). */
  clear() {
    clearTimeout(this._timer); clearTimeout(this._dropTimer);
    this.pending.clear(); this.meshing.clear();
    this.token += 1;
    for (const zone of this.list) this._drop(zone);
    this.textures.release([this.v.scene], Infinity);
    this.list = []; this.seen = new Map();
    this.c = this.shifted = this.base = this.origin = 0;
    this.active = this.v.walk.noLoops = this.v.renderer.localClippingEnabled = false;
    Object.assign(this.v.walk?.walker ?? {}, { size: 1, scale: 1 });
  }
}
const ENTRY_X = seamWest() + 1.5;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
