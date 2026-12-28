// Førstepersons gange: bevegelse med treghet, kollisjon, hodebevegelse og fottrinn.
// I dypt vann flyter man i overflaten i stedet for å gå på bunnen. Mellomrom hopper (høyere fra et
// stupebrett), og går man utfor en kant, faller man – ned i vannet med et plask (splash). C kryper (core/crawl.js).
import { TILE, getTile, WATER_SURFACE } from '../core/level.js';
import { inWater } from '../core/corners.js';
import { groundAt, headAt } from '../core/heights.js';
import { escalatorVelocity } from '../core/escalators.js';
import { objectGround } from '../core/objects.js';
import { moveCircle, resolveCircle, STEP_UP } from '../world/collision.js';
import { SHOP_INTERIORS, shopInteriorMap } from '../core/shop-interiors.js';
import { FINISHES } from '../core/finishes.js';
import { BODY, CRAWL, canStand } from '../core/crawl.js';
import { stepDive } from './dive.js';

export const EYE = 1.62;
export const SWIM_EYE = 0.3; // øyehøyde over vannflaten når man svømmer
const RADIUS = 0.28;
const WALK = 1.55;
const RUN = 3.1;
const STEP = 0.72; // meter per fottrinn
const GRAVITY = 9.8;
const JUMP = 3.4; // m/s opp (ca. 0,6 m hopp)
const SPRING = 5.4; // fra et stupebrett (ca. 1,5 m)
/** Trampolinene (core/object-walk.js bounce): duken gir etter (SAG m), man spretter av seg selv (KEEP av farten, til under MIN m/s) og høyere for hvert sprett med hopp holdt inne (GAIN, opp til MAX m/s ≈ 3,6 m). */
export const TRAMPOLINE = { SAG: 0.07, JUMP: 6.2, MAX: 8.4, GAIN: 1.12, KEEP: 0.62, MIN: 2.2 };
const DROP = 0.5; // så mye lavere bakken må være før man faller i stedet for å gå ned
const MAX_LAG = 0.12; // så langt føttene kan henge etter bakken på vei opp (utjevningen av kameraet)

/** Underlaget for fottrinn. finish = belegget i ruten: fliser (eller temaets eget belegg, tiles.step). */
export function surfaceFor(theme, tile, finish = 0, shopStyle = 0) {
  if (tile === TILE.WATER) return theme.pit === 'balls' ? 'balls' : 'water';
  if (finish) return FINISHES[finish]?.step ?? SHOP_INTERIORS[FINISHES[finish]?.style ?? shopStyle - 1]?.step ?? theme.tiles?.step ?? 'tile';
  return theme.sound.step;
}

/** Svømmer man over en bunn i høyde floorY? (Vannet når over haken.) scale: kroppens størrelse (liten i Noclip). */
export function isSwimming(floorY, scale = 1) {
  return floorY + EYE * scale < WATER_SURFACE + SWIM_EYE;
}

/**
 * Øyehøyden over en bunn: man vasser til vannet blir for dypt, så flyter man. low: 1 = kryper. scale: kroppens størrelse.
 * lift: vannflaten der man er, over den vanlige (dønningene i Pool Day, world/swell.js): den som svømmer, følger bølgen.
 */
export function eyeHeight(floorY, low = 0, scale = 1, lift = 0) {
  return Math.max(floorY + (EYE + (CRAWL.EYE - EYE) * low) * scale, WATER_SURFACE + SWIM_EYE + lift);
}

/** Hvor fort størrelsen glir mot målet (per sekund): et par sekunder i gangen mellom nivåene. */
const GROW = 0.9;

/** Innstillingen Head bob (settings.headBob): hvor mye hodet går opp og ned og fra side til side når man går. */
export const HEAD_BOB = Object.freeze({ full: 1, reduced: 0.4, off: 0 });

export class Walker {
  constructor() {
    this.x = 0;
    this.z = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.vx = 0;
    this.vz = 0;
    this.floorY = 0;
    this.distance = 0;
    this.stepPhase = 0;
    this.sensitivity = 1;
    this.invertY = false; // speilvendt vertikal musebevegelse (settings.invertY)
    this.visited = null;
    this.dip = 0; // hvor dypt hodet er dukket etter et plask (m): glir mot dipTarget, som avtar raskt
    this.dipTarget = 0;
    this.bobScale = 1; // hodebevegelse (mindre under drømmegange)
    this.headBob = 1; // innstillingen Head bob (HEAD_BOB): mindre eller ingen for dem som blir uvel av den
    this.vy = 0; // fart opp/ned i et hopp eller fall
    this.splash = 0; // farten man traff vannet med denne rammen (walkmode lager plasket), ellers 0
    this.bounced = 0; // farten man traff en trampoline med denne rammen (walkmode lager lyden), ellers 0
    this._jumpHeld = false;
    this.wantDown = false; // valgt med C
    this.down = false; // kryper akkurat nå: valgt, eller fordi det ikke er plass til å stå
    this.low = 0; // kameraet på vei ned (0 = står, 1 = kryper)
    // Kroppens størrelse (1 = vanlig): size er målet (Noclip, gen/noclip-scale.js), scale glir dit. Øyne, kropp, radius, fart og
    // skritt følger scale.
    this.size = 1;
    this.scale = 1;
    this.diving = false;
    this.diveEye = 0;
  }

  get underwater() {
    return this.diving && this.diveEye < WATER_SURFACE;
  }

  /** Radius og kroppshøyde (stående eller krypende) med størrelsen. */
  get radius() {
    return RADIUS * this.scale;
  }

  body(down = this.down) {
    return (down ? CRAWL.BODY : BODY) * this.scale;
  }

  /** C: ned på alle fire, eller opp igjen når det er plass. */
  toggleCrawl() {
    if (this.seated) return; // sitter/ligger: øyehøyden settes av den som satte en ned (seatDrop)
    this.wantDown = !this.wantDown;
  }

  /** Opp med en gang (stiger, sklier, nytt startpunkt). */
  stand() {
    this.wantDown = this.down = this.diving = false;
    this.low = 0;
  }

  /** Bakken under føttene: gulvet, eller en gjenstand man kan gå på (stupebrettet). */
  ground(level) {
    const g = groundAt(level, this.x, this.z, this.floorY);
    const held = this.carry?.(this.x, this.z); // et gulv som beveger seg (kabinen i taubanen, view3d/cable-car.js)
    if (held != null && held > g) return { y: held, spring: false, bounce: false, object: true };
    const on = objectGround(level, this.x, this.z, this.floorY + STEP_UP);
    if (!on || on.y <= g) return { y: g, spring: false, bounce: false, object: false };
    return { ...on, y: on.bounce ? on.y - TRAMPOLINE.SAG : on.y, object: true }; // duken gir etter under en
  }

  /** Høyden: går ned trapper og kanter, faller (tyngdekraft) og hopper; plask når man treffer vannet. */
  _vertical(dt, input, level, here) {
    const ground = this.ground(level);
    const jump = input.jumping && !this._jumpHeld && !this.seated;
    this._jumpHeld = !!input.jumping;
    if (this.vy === 0 && ground.y >= this.floorY - DROP) {
      this.floorY += (ground.y - this.floorY) * Math.min(1, dt * 6);
      // Bratte trapper stiger fortere enn utjevningen. Hang føttene langt etter, ville etasjen under
      // et dekke blitt valgt (groundAt med y, DECK_SNAP) – man falt gjennom galleriet og satt fast.
      this.floorY = Math.max(this.floorY, ground.y - MAX_LAG);
      if (jump && !this.down && (ground.object || here !== TILE.WATER)) this.vy = (ground.bounce ? TRAMPOLINE.JUMP : ground.spring ? SPRING : JUMP) * Math.sqrt(this.scale); // ikke fra bunnen av bassenget
      return;
    }
    const before = this.floorY;
    this.vy -= GRAVITY * dt;
    this.floorY += this.vy * dt;
    if (this.vy > 0 && this.floorY + this.body() > headAt(level, Math.floor(this.x), Math.floor(this.z), before)) this.vy = 0; // taket
    if (here === TILE.WATER && before > WATER_SURFACE && this.floorY <= WATER_SURFACE) {
      this.splash = Math.max(0.5, -this.vy);
      this.dipTarget = Math.min(0.7, 0.2 + this.splash * 0.1);
      this.vy *= 0.3; // vannet bremser
    }
    if (this.floorY <= ground.y) {
      const hit = -this.vy;
      this.floorY = ground.y;
      this.vy = 0;
      if (ground.bounce && hit > TRAMPOLINE.MIN && !this.down) { // spretter: høyere med hopp holdt inne, ellers dør det ut
        this.vy = input.jumping ? Math.min(TRAMPOLINE.MAX, Math.max(TRAMPOLINE.JUMP, hit * TRAMPOLINE.GAIN)) : hit * TRAMPOLINE.KEEP;
        this.bounced = hit;
        this.dipTarget = Math.max(this.dipTarget, Math.min(0.3, hit * 0.04)); // duken svikter under en
      }
    }
  }

  reset(level, spawn) {
    this.shopSurfaces = shopInteriorMap(level);
    this.x = spawn.x;
    this.z = spawn.z;
    this.yaw = spawn.a;
    this.pitch = 0;
    this.vx = this.vz = this.vy = 0;
    this.distance = 0;
    this.stepPhase = 0;
    this.floorY = groundAt(level, this.x, this.z);
    this.floorY = Math.max(this.floorY, objectGround(level, this.x, this.z)?.y ?? -Infinity); // start oppå stupebrettet
    this.visited = new Uint8Array(level.w * level.h);
    this.seated = false;
    this.seatYaw = null;
    this.seatDrop = 0;
    this.waveLift = 0;
    this.stand();
    this.scale = this.size; // et nytt sted: ingen gliding
    this.down = !canStand(level, this.x, this.z, this.floorY, this.radius, this.body(false)); // startpunkt i en krypegang
    this.low = this.down ? 1 : 0;
  }

  /** Lander i vannet etter en sklietur (se Rider.update): fart, retning og et dukk. */
  land(level, { x, z, vx, vz, speed }) {
    [this.x, this.z] = resolveCircle(level, x, z, this.radius);
    this.vx = vx * 0.5;
    this.vz = vz * 0.5;
    this.yaw = Math.atan2(-vx, -vz);
    this.pitch = 0;
    this.floorY = groundAt(level, this.x, this.z);
    this.vy = 0;
    this.dipTarget = Math.min(0.6, 0.25 + speed * 0.05);
    this.stand();
  }

  /** Etter at rommet er endret: skyv ut av eventuelle nye vegger. */
  settle(level) {
    [this.x, this.z] = resolveCircle(level, this.x, this.z, this.radius);
    if (!this.visited || this.visited.length !== level.w * level.h) this.visited = new Uint8Array(level.w * level.h);
  }

  /**
   * @returns {string|null} underlag hvis et fottrinn skjedde denne rammen
   */
  update(dt, input, level, theme) {
    const [lx, ly] = input.consumeLook();
    const sens = 0.0022 * this.sensitivity;
    this.yaw -= lx * sens;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + (this.invertY ? ly : -ly) * sens));
    // Et mykt dukk i stedet for et rykk: hodet glir ned på et par tidels sekund og kommer rolig opp igjen.
    this.dip += (this.dipTarget - this.dip) * Math.min(1, dt * 8);
    this.dipTarget *= Math.exp(-dt * 3);

    const dived = stepDive(this, dt, input, level);
    if (dived !== false) return dived;

    // seated: i stolen (Night Shift, view3d/shift-run.js) – man kan se seg rundt, ikke gå.
    let f = this.seated ? 0 : input.forward;
    let s = this.seated ? 0 : input.strafe;
    const len = Math.hypot(f, s);
    if (len > 1) {
      f /= len;
      s /= len;
    }
    const tile = inWater(level, this.x, this.z) ? TILE.WATER : getTile(level, Math.floor(this.x), Math.floor(this.z));
    // Vasser man (ikke står over vannet på stupebrettet), går det tregere.
    const wading = tile === TILE.WATER && this.floorY < WATER_SURFACE;
    this.scale += (this.size - this.scale) * Math.min(1, dt * GROW);
    if (Math.abs(this.size - this.scale) < 0.002) this.scale = this.size;
    const slow = (isSwimming(this.floorY, this.scale) ? 0.45 : wading ? 0.6 : 1) * (0.4 + 0.6 * this.scale); // små skritt
    // Nede holder hele fotavtrykket en nede; oppreist stopper kollisjonen en ved åpningen, ikke dette.
    // Sitter man, er man ikke på huk: seatDrop regnes fra stående øyehøyde (ellers havner man under gulvet).
    if (this.seated) this.wantDown = false;
    this.down = !this.seated && (this.wantDown || !canStand(level, this.x, this.z, this.floorY, this.down ? this.radius : 0, this.body(false)));
    this.low += ((this.down ? 1 : 0) - this.low) * Math.min(1, dt * 7);
    const body = this.body();
    const speed = (this.down ? (input.running ? CRAWL.RUN : CRAWL.SPEED) : input.running ? RUN : WALK) * slow * (this.weary ?? 1); // weary: trøtt (view3d/noclip-camp.js)
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const tx = (-sin * f + cos * s) * speed;
    const tz = (-cos * f - sin * s) * speed;
    const k = Math.min(1, dt * 8);
    this.vx += (tx - this.vx) * k;
    this.vz += (tz - this.vz) * k;

    const px = this.x;
    const pz = this.z;
    // Den som sitter (en stol, roret, Night Shift), flyttes ikke – heller ikke ut av stolen av kollisjonen, som ellers ga fottrinn hver ramme.
    if (!this.seated) [this.x, this.z] = moveCircle(level, this.x, this.z, this.vx * dt, this.vz * dt, this.radius, true, this.floorY, body, this.carry);
    const moved = Math.hypot(this.x - px, this.z - pz);
    this.distance += moved;

    const [ex, ez] = escalatorVelocity(level, this.x, this.z, this.floorY, this.vy);
    // Transport gir verken fottrinn eller hodevugging; kollisjon og vern gjelder fortsatt.
    if (ex || ez) [this.x, this.z] = moveCircle(level, this.x, this.z, ex * dt, ez * dt, this.radius, true, this.floorY, body, this.carry);

    const here = inWater(level, this.x, this.z) ? TILE.WATER : getTile(level, Math.floor(this.x), Math.floor(this.z));
    // Etter dekket man står på; går man utfor kanten, faller man ned i etasjen under.
    this._vertical(dt, input, level, here);
    if (this.visited) {
      const i = Math.floor(this.z) * level.w + Math.floor(this.x);
      if (i >= 0 && i < this.visited.length) this.visited[i] = 1;
    }

    const before = Math.floor(this.stepPhase);
    this.stepPhase += moved / ((this.down ? CRAWL.STEP : STEP) * this.scale);
    if (Math.floor(this.stepPhase) === before || this.vy !== 0) return null; // ingen fottrinn i lufta
    const cell = Math.floor(this.z) * level.w + Math.floor(this.x);
    // Oppe på stupebrettet over vannet: harde trinn, ikke plask.
    if (here === TILE.WATER && this.floorY > WATER_SURFACE) return surfaceFor(theme, TILE.FLOOR, 1);
    return surfaceFor(theme, here, level.finish?.[cell] ?? 0, this.shopSurfaces?.[cell] ?? 0);
  }

  applyToCamera(camera) {
    const speed = Math.hypot(this.vx, this.vz);
    const amp = 0.035 * this.scale * Math.min(1.4, speed / (WALK * (0.4 + 0.6 * this.scale))) * (isSwimming(this.floorY, this.scale) ? 0.5 : 1) * this.bobScale * this.headBob * (1 + this.low);
    const phase = this.stepPhase * Math.PI;
    const bob = (Math.abs(Math.sin(phase)) - 0.5) * amp;
    const sway = Math.cos(phase) * amp * 0.4;
    const camY = this.diving ? this.diveEye + bob * 0.4 : eyeHeight(this.floorY, this.low, this.scale, this.waveLift ?? 0) + bob - this.dip - (this.seatDrop ?? 0);
    camera.position.set(
      this.x + Math.cos(this.yaw) * sway,
      camY,
      this.z - Math.sin(this.yaw) * sway,
    );
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  /** Andel av gangbare ruter man har vært innom (0..1). */
  explored(level) {
    if (!this.visited) return 0;
    let open = 0;
    let seen = 0;
    for (let i = 0; i < level.tiles.length; i++) {
      if (level.tiles[i] === TILE.WALL || level.tiles[i] === TILE.PILLAR) continue;
      open++;
      if (this.visited[i]) seen++;
    }
    return open ? seen / open : 0;
  }
}
