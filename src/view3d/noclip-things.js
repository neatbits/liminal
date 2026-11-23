// Småtingene i Noclip i gåmodus (gen/noclip-things.js): telefonen som begynner å ringe når man nærmer seg – E svarer, og i røret
// hører man det teksten sier (audio/phone-calls.js: en stemme, pust, en summetone) – og nøkkelen til den låste døren i nivået (WalkMode.doorLock sier «Locked» til man har tatt den). Bare i
// området man er i; det man har gjort, huskes på gjenstandene i området resten av turen. Prestasjonene: core/achievements.js.
import { posed } from './pose-cache.js';
import { ringBuffer, playPhone } from '../audio/phone.js';
import { CALLS, playCall } from '../audio/phone-calls.js';
import { noteAchievements } from './achievements.js';
import { NoclipEvents } from './noclip-events.js';
import { NoclipCashier } from './noclip-cashier.js'; // ekspeditøren i butikken: én replikk per tur
import { NoclipGate } from './noclip-gate.js'; // sperren: døren ut er låst til man har brukt nivåets ting
import { NoclipCctv } from './noclip-cctv.js'; // TV-ene som viser deg selv
import { NoclipPhotos } from './noclip-photos.js'; // bildene: tatt på noen nivåer, henger på senere
import { NoclipNotes } from './noclip-notes.js'; // lappene fra andre (E) og høyttaleren over bassenget

const RING_NEAR = 16; // m: nærmere enn dette ringer telefonen
const RING_EVERY = 3.4; // s mellom ringene
const REACH = 1.8; // m: nær nok til å svare eller ta nøkkelen
// Det man hører i røret, ett per telefon på turen (i rekkefølge).

export class NoclipThings {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.wait = 0;
    this.calls = 0; // telefoner besvart på turen
    this.events = new NoclipEvents(noclip); // hendelsene i nivåene: radioen, lyset som dupper, ekkoet, lyden langt borte
    this.cashier = new NoclipCashier(noclip);
    this.gate = new NoclipGate(noclip);
    this.cctv = new NoclipCctv(noclip);
    this.photos = new NoclipPhotos(noclip); // startes av NoclipRun.start (ny tur eller fortsatt)
    this.notes = new NoclipNotes(noclip);
    noclip.ex.v.walk.onStep = (surface, volume) => this.events.step(surface, volume);
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    this.calls = 0;
    this.wait = 0;
    this.events.reset();
    this.cashier.reset();
    this.gate.reset();
    this.cctv.reset();
    this.notes.reset();
  }

  /** Strømmen fra hendelsene og sperren (lyset som dupper), ganget inn i view3d/explore.js. */
  get power() {
    return this.events.power * this.gate.power;
  }

  _level() {
    const zones = this.noclip.zones;
    return this.noclip.run && zones.active ? zones.zone?.level ?? null : null;
  }

  /** Avstanden fra der man står til gjenstanden, og retningen (x, z). */
  _toward(level, o) {
    const p = posed(level, o);
    const w = this.v.walk.walker;
    return { d: Math.hypot(p.x - w.x, p.z - w.z), dx: p.x - w.x, dz: p.z - w.z };
  }

  _near(test) {
    const level = this._level();
    if (!level) return null;
    return level.objects.find((o) => test(o) && this._toward(level, o).d < REACH) ?? null;
  }

  /** Hver ramme: ringer telefonen? Fra den siden den er, svakere og mørkere lenger unna. */
  update(dt) {
    this.events.update(dt);
    this.gate.update(dt);
    this.cctv.update(dt);
    this.photos.update(dt);
    this.notes.update(dt);
    const level = this._level();
    if (!level || this.v.walk.paused) return;
    const phone = level.objects.find((o) => o.ring && !o.answered);
    if (!phone) return;
    const { d, dx, dz } = this._toward(level, phone);
    if (d > RING_NEAR) return void (this.wait = 0.6); // første ring like etter at man kommer nær
    if ((this.wait -= dt) > 0 || !this.v.walk.sound) return;
    this.wait = RING_EVERY;
    const engine = this.v.audio;
    if (!engine.ctx) return;
    const yaw = this.v.walk.walker.yaw;
    const pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(0.5, d); // høyre = (cos yaw, −sin yaw)
    playPhone(engine, (engine.phoneRing ??= ringBuffer(engine.ctx)), pan, 0.08 + 0.5 * (1 - d / RING_NEAR), 9000 - d * 350);
  }

  prompt() {
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (this._near((o) => o.ring && !o.answered)) return `${e} answer the phone`;
    if (this._near((o) => o.id === 'key' && !o.taken)) return `${e} take the key`;
    return this.gate.prompt() ?? this.notes.prompt() ?? this.cashier.prompt() ?? this.events.prompt();
  }

  /** E: svarer telefonen, tar nøkkelen eller snakker med ekspeditøren. Returnerer true når noe ble brukt. */
  use() {
    if (this.gate.use() || this.notes.use() || this.cashier.use()) return true;
    const v = this.v;
    const phone = this._near((o) => o.ring && !o.answered);
    if (phone) {
      phone.answered = true;
      const call = this.calls++ % CALLS.length;
      if (v.walk.sound && v.audio.ctx) playCall(v.audio, call); // det teksten sier, hører man i røret (audio/phone-calls.js)
      v.hud.flash(CALLS[call].text, 7000);
      noteAchievements(v, { answered: 1 }, this.noclip._live());
      return true;
    }
    const key = this._near((o) => o.id === 'key' && !o.taken);
    if (key) {
      key.taken = true;
      const item = this.noclip.zones.zone.world?.objects.items.find((it) => it?.userData.object === key);
      if (item) item.visible = false;
      v.hud.flash('A key. It looks like it fits a door somewhere here.', 3500);
      return true;
    }
    return this.events.use(); // radioen
  }

  /** WalkMode.doorLock: «Locked» for den låste døren til man har nøkkelen; første gang den åpnes, er det en prestasjon. */
  doorLock(i) {
    const gate = this.gate.doorLock(i);
    if (gate) return gate;
    const level = this._level();
    if (!level?.locks?.includes(i)) return null;
    const key = level.objects.find((o) => o.id === 'key' && o.opens === i);
    if (!key?.taken) return 'Locked. Maybe the key is somewhere around here.';
    if (!key.used) {
      key.used = true;
      noteAchievements(this.v, { unlocked: 1 }, this.noclip._live());
    }
    return null;
  }
}
