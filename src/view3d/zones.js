// Områdene i Noclip (gen/zones.js): én sammenhengende verden. Området man går i, og naboene før og etter, er bygget og
// står ved siden av hverandre; hvert er klippet til sin side av skjøtene (world/clip.js). Krysser man skjøten midt i
// en gang, blir naboen verdenen man går i (storeys.adopt) og alt flyttes, så den står i origo – uten at noe synes.
// Neste område lages i bakgrunnen (view3d/zone-worker.js; går ikke det, her) og bygges i 3D når det er klart: en kort
// pause mens man går, men aldri en svart skjerm. Man kan gå tilbake. De hundre nivåene er alltid de samme (gen/noclip-levels.js);
// på det siste er det ingen gang videre, bare døren tilbake til butikken.
import { buildWorld } from '../world/build.js';
import { warmTextures } from '../world/texture-warm.js';
import { showZone, hurry } from './zone-show.js';
import { SEAM, makeZone, zoneOffset, seamWest, seamEast } from '../gen/zones.js';
import { clipZone, zonePlanes, showNeighbours } from './zone-clip.js';
import { markWall, noclipMood, noclipLook, noclipGrime } from '../gen/noclip.js';
import { NOCLIP_SEED, LAST_LEVEL } from '../gen/noclip-levels.js';
import { activeTint, tintFactor } from '../core/tints.js';
import { quietMood } from './mood.js';
import { getTheme } from '../core/themes.js';
import { yawFromDir } from '../core/spawn.js';
import { packSeen, unpackSeen } from '../world/discover.js';
import { playerSize } from '../gen/noclip-scale.js';
import { placeInCity, refreshCities, zoneCity } from './zone-city.js';
import { shiftZones } from './zone-shift.js';

const KEEP = 1; // så mange områder før og etter som holdes bygget
const LATER = 400; // ms etter et bytte før neste område lages (man er i gangen)
const HURRY = 10; // m fra skjøten: er naboen ikke helt inne, legges den inn med en gang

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
    this.saved = {}; // det man hadde sett da turen ble lagret (resume.maps), leses inn når området lages
  }

  get zone() {
    return this.list[this.c];
  }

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
    placeInCity(this.list, i); // byen rundt (view3d/zone-city.js): det første området står i origo, som byen viewer bygde
    this._clip(first);
    this._later();
  }

  /** Det området i lages fra (gen/zones.js makeZone): nivået, stemningen og brevet som hører til, og om det er tatt (view3d/letters.js). */
  _request(i) {
    return { index: i, mood: noclipMood(i + 1, this.cap), ...(this.letterFor?.(i) ?? { letter: null }), camp: this.campFor?.(i) ?? null }; // camp: leiren som står der (view3d/noclip-camp.js)
  }

  _store(i, made) {
    const zone = { ...made, world: null, offset: null, planes: zonePlanes() };
    if (i === 0) markWall(zone.level); // firkanten tilbake til butikken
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

  /** I bakgrunnen; bygges i 3D når det kommer tilbake (om man fortsatt er i nærheten). */
  _ask(i) {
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
    this.worker.postMessage({ id: `${this.token}:${i}`, ...this._request(i) });
  }

  _arrived({ id, zone, prebuilt, error }) {
    const [token, index, kind] = id.split(':');
    const i = Number(index);
    if (!this.active || Number(token) !== this.token) return;
    if (kind === 'm') { // bare flatene til et område man går tilbake til
      if (!this.meshing.delete(i) || !this.list[i]) return;
      this.list[i].prebuilt = prebuilt ?? null;
      if (Math.abs(i - this.c) <= KEEP) this._build(i, false, true);
      return;
    }
    if (!this.pending.has(i)) return;
    this.pending.delete(i);
    if (error || !zone) return void this._make(i);
    this._store(i, zone).prebuilt = prebuilt ?? null;
    if (Math.abs(i - this.c) <= KEEP) this._build(i, false, true);
    setTimeout(() => this.active && this.v.audio.prepare(getTheme(zone.level.theme)), 300); // romklangen før man kommer dit
    this._ask(i + 1 <= this.c + KEEP + 1 ? i + 1 : -1); // ett lenger: byen rundt naboen vet da hvor området etter står
  }

  /** Flatene til et område som er laget før (og kastet): lages i bakgrunnen igjen. */
  _askMeshes(i) {
    if (this.meshing.has(i)) return;
    this.meshing.add(i);
    this.worker.postMessage({ id: `${this.token}:${i}:m`, level: this.list[i].level });
  }

  /**
   * Bygger område i ved siden av naboen som allerede står. Flatene med bakt lys kommer ferdige fra bakgrunnen (prebuilt);
   * her settes bare 3D-en sammen. now: man er allerede ved skjøten – lag det som mangler her og nå. ready: svaret fra
   * bakgrunnen er her (da bygges det selv uten flatene, om de ikke kunne lages der).
   */
  _build(i, now = false, ready = false) {
    if (i < 0 || i > LAST_LEVEL || this.list[i]?.world) return;
    if (!this.list[i] && !now) return void this._ask(i);
    const zone = this.list[i] ?? this._make(i);
    if (!zone.prebuilt && !now && !ready && this.worker) return void this._askMeshes(i);
    if (now) return void this._assemble(zone, i, true);
    if (zone.warming) return;
    // Teksturene til et nytt tema males og lastes opp i små biter først (world/texture-warm.js), så settes 3D-en sammen.
    zone.warming = true;
    const token = this.token;
    warmTextures(zone.level, this.v.renderer, this.v.anisotropy).then(() => {
      zone.warming = false;
      if (this.active && this.token === token && this.list[i] === zone && !zone.world && Math.abs(i - this.c) <= KEEP) this._assemble(zone, i, false);
    });
  }

  _assemble(zone, i, now) {
    const v = this.v;
    const next = this.list[i + 1];
    const prev = this.list[i - 1];
    if (prev?.offset) [zone.offset, zone.y] = [add(prev.offset, zoneOffset(prev, zone)), prev.y + (prev.lift ?? 0)];
    else if (next?.offset) [zone.offset, zone.y] = [sub(next.offset, zoneOffset(zone, next)), next.y - (zone.lift ?? 0)];
    else return;
    const world = buildWorld(zone.level, { anisotropy: v.anisotropy, waterQuality: false, waterDetail: v.settings.waterDetail, waterWaves: v.settings.waterWaves, prebuilt: zone.prebuilt, grass: v.grassDensity, cityAround: zoneCity(this.list, i) });
    zone.prebuilt = null; // geometrien eier arrayene nå; kastes området, lages flatene på nytt i bakgrunnen
    world.zone = true;
    world.setGrime(noclipGrime(i + 1, NOCLIP_SEED));
    world.setBoost(1);
    world.setPower(v.walk.power ?? 1);
    world.group.position.set(zone.offset[0], zone.y, zone.offset[1]); // y: områdene høyere eller lavere (trapper mellom nivåene)
    zone.world = world;
    this._clip(zone);
    showZone(v, zone, now); // inn i scenen uten hakk (view3d/zone-show.js)
  }

  /** Klippingen og bakken utenfor (view3d/zone-clip.js): avhenger av hvor man står. */
  _clip(zone) {
    clipZone(zone, this.list.indexOf(zone), this.zone, this.c);
  }

  _later() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.active && this._settle(), LATER);
  }

  /** Naboene bygges, og det som er lenger unna, kastes (nivået huskes, så det kan bygges igjen). */
  _settle() {
    for (let i = this.c - KEEP; i <= this.c + KEEP; i++) this._build(i);
    for (const i of [this.c - KEEP - 1, this.c + KEEP + 1]) this._ask(i); // bare nivået (view3d/zone-city.js)
    this.list.forEach((zone, i) => {
      if (zone.world && Math.abs(i - this.c) > KEEP) this._drop(zone);
    });
  }

  _drop(zone) {
    if (!zone?.world) return; // listen har hull når man fortsatte en tur langt inne (områdene før er ikke laget)
    this.v.scene.remove(zone.world.group);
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
    const { x, z } = v.walk.walker;
    const zone = this.zone;
    showNeighbours(this.list, this.c, x, z); // i et landskap: bare fra skuret (view3d/zone-clip.js)
    if (v.walk.plane?.active) return; // i flyet (Noclip 39): flyet kan være langt forbi skjøtene, men man bytter bare område til fots
    // Snart ved skjøten, og naboen er ikke helt inne: inn med en gang (view3d/zone-show.js hurry), så det ikke står et tomrom der.
    const ahead = !zone.last && x > seamEast(zone.level) - HURRY ? 1 : zone.entry !== null && !zone.noReturn && x < seamWest() + HURRY ? -1 : 0;
    if (ahead && this.list[this.c + ahead]?.world) hurry(v, this.list[this.c + ahead]);
    if (!zone.last && x > seamEast(zone.level)) this._cross(1, depthChanged);
    else if (zone.entry !== null && !zone.noReturn && x < seamWest()) this._cross(-1, depthChanged); // døren gikk igjen bak deg
  }

  _cross(d, depthChanged) {
    const v = this.v;
    const i = this.c + d;
    if (!this.list[i]?.world) this._build(i, true); // kom fram før den var klar: lag og bygg nå
    const to = this.list[i];
    if (!to?.world) return;
    hurry(v, to); // inn med en gang, om gjenstandene ikke var bakt eller det fortsatt legges inn litt om gangen (view3d/zone-show.js)
    const [dx, dz] = to.offset;
    const dy = to.y ?? 0; // trappen opp eller ned: området man går inn i, står i origo også i høyden
    shiftZones(v, this.list, [dx, dy, dz]); // view3d/zone-shift.js
    this.shifted += dx;
    this.c = i;
    for (const zone of this.list) if (zone?.world) this._clip(zone); // etter byttet: klippingen avhenger av hvor man står
    // Det nye temaets eksponering og fargebehandling glir over, ellers blinket hele bildet (view3d/look-ease.js).
    v.lookEase.easing = true;
    quietMood(v, noclipLook(i + 1, this.cap)); // Nightmare fra nivå 21 (gen/noclip.js)
    v.walk.walker.size = playerSize(i + 1); // krymper eller vokser i gangen (view3d/walker.js glir over)
    v.storeys.adopt(to.level, to.world);
    v.lookEase.easing = false;
    depthChanged(i + 1);
    this._later();
  }

  /** Alle områdene kastes (ut av modusen, eller tilbake til butikken). */
  clear() {
    clearTimeout(this._timer);
    this.pending.clear();
    this.meshing.clear();
    this.token += 1; // svar fra bakgrunnen som kommer etterpå, gjelder ikke lenger
    for (const zone of this.list) this._drop(zone);
    this.list = [];
    this.seen = new Map();
    this.c = 0;
    this.shifted = 0;
    this.base = this.origin = 0;
    this.active = false;
    this.v.walk.noLoops = false;
    const w = this.v.walk?.walker;
    if (w) w.size = w.scale = 1; // vanlig størrelse igjen utenfor Noclip
  }
}

const ENTRY_X = seamWest() + 1.5; // der man står når man fortsetter: i gangen inn, øst for skjøten

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export { SEAM };
