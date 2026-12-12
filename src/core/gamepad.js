// Ren logikk for håndkontroll (Xbox, PlayStation, Steam Deck via standard W3C Gamepad API):
// dødsone og myk responskurve for stikkene, kantdeteksjon (trykket/sluppet) og menynavigering med
// jevn gjentakelse. Fri for DOM og three.js – testes i test/gamepad.test.js.

/** Standard W3C-knapper (Xbox / Steam Deck-navn). */
export const PAD = Object.freeze({
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  BACK: 8,
  START: 9,
  L3: 10,
  R3: 11,
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
});

export const GAMEPAD = Object.freeze({
  DEAD_MOVE: 0.16,
  DEAD_LOOK: 0.14,
  LOOK_SPEED: 880, // piksel-ekvivalent per sekund ved fullt utslag (ganges med settings.sensitivity i Walker)
  TRIGGER: 0.35, // analog utløser over dette regnes som trykket
  NAV_AXIS: 0.55, // venstre stikke i menyer
  REPEAT_DELAY: 0.36, // s før gjentakelse i menyer
  REPEAT_RATE: 0.11, // s mellom gjentakelser
});

/** Radial dødsone + myk kurve (presis finjustering rundt midten, full fart ytterst). */
export function stickCurve(x = 0, y = 0, dead = GAMEPAD.DEAD_MOVE, power = 1.6) {
  const rx = Number.isFinite(x) ? x : 0;
  const ry = Number.isFinite(y) ? y : 0;
  const len = Math.hypot(rx, ry);
  if (len <= dead) return [0, 0];
  const clamped = Math.min(1, len);
  const norm = (clamped - dead) / (1 - dead);
  const scaled = Math.pow(norm, power);
  return [(rx / len) * scaled, (ry / len) * scaled];
}

function buttonDown(btn) {
  if (!btn) return false;
  if (typeof btn === 'number') return btn > GAMEPAD.TRIGGER;
  return Boolean(btn.pressed) || (Number(btn.value) || 0) > GAMEPAD.TRIGGER;
}

/** Leser ett rått W3C-gamepad-objekt til normaliserte akser og knapper. */
export function readPad(raw) {
  if (!raw || raw.connected === false) return null;
  const axes = raw.axes ?? [];
  const buttons = raw.buttons ?? [];
  const [mx, my] = stickCurve(axes[0], axes[1], GAMEPAD.DEAD_MOVE, 1.35);
  const [lx, ly] = stickCurve(axes[2], axes[3], GAMEPAD.DEAD_LOOK, 1.85);
  const pressed = new Set();
  for (let i = 0; i < buttons.length; i++) {
    if (buttonDown(buttons[i])) pressed.add(i);
  }
  return { moveX: mx, moveY: my, lookX: lx, lookY: ly, pressed };
}

function rawNav(pad) {
  if (!pad) return null;
  const { pressed, moveX, moveY } = pad;
  if (pressed.has(PAD.UP)) return 'up';
  if (pressed.has(PAD.DOWN)) return 'down';
  if (pressed.has(PAD.LEFT)) return 'left';
  if (pressed.has(PAD.RIGHT)) return 'right';
  if (Math.abs(moveY) >= GAMEPAD.NAV_AXIS || Math.abs(moveX) >= GAMEPAD.NAV_AXIS) {
    return Math.abs(moveY) >= Math.abs(moveX) ? (moveY < 0 ? 'up' : 'down') : (moveX < 0 ? 'left' : 'right');
  }
  return null;
}

/** Holder knappetilstand fra ramme til ramme for kanter, L3-løpetoggle og menygjentakelse. */
export class GamepadState {
  constructor() {
    this.reset();
  }

  reset() {
    this.connected = false;
    this.prev = new Set();
    this.now = new Set();
    this.down = new Set(); // akkurat trykket denne rammen
    this.up = new Set(); // akkurat sluppet denne rammen
    this.move = [0, 0]; // [strafe, forward]
    this.look = [0, 0]; // [dx, dy] i piksler for denne rammen
    this.runToggled = false;
    this.navDir = null;
    this._navHeld = null;
    this._navTimer = 0;
  }

  /** Oppdaterer fra listen over tilkoblede kontrollere (f.eks. navigator.getGamepads()). */
  step(rawList, dt = 1 / 60) {
    const pads = Array.from(rawList ?? []).map(readPad).filter(Boolean);
    const pad = pads.find((p) => p.pressed.size || p.moveX || p.moveY || p.lookX || p.lookY) ?? pads[0] ?? null;
    if (!pad) {
      if (this.connected) this.reset();
      return this;
    }
    this.connected = true;
    this.prev = this.now;
    this.now = pad.pressed;
    this.down = new Set([...this.now].filter((b) => !this.prev.has(b)));
    this.up = new Set([...this.prev].filter((b) => !this.now.has(b)));
    this.move = [pad.moveX, -pad.moveY];
    const stepDt = Math.max(0, Math.min(0.05, Number(dt) || 0));
    this.look = [pad.lookX * GAMEPAD.LOOK_SPEED * stepDt, pad.lookY * GAMEPAD.LOOK_SPEED * stepDt];

    if (this.down.has(PAD.L3)) this.runToggled = !this.runToggled;
    if (!pad.moveX && !pad.moveY && this.runToggled && !this.down.has(PAD.L3)) this.runToggled = false;

    const dir = rawNav(pad);
    this.navDir = null;
    if (!dir) {
      this._navHeld = null;
      this._navTimer = 0;
    } else if (dir !== this._navHeld) {
      this._navHeld = dir;
      this._navTimer = GAMEPAD.REPEAT_DELAY;
      this.navDir = dir;
    } else {
      this._navTimer -= stepDt;
      if (this._navTimer <= 0) {
        this._navTimer += GAMEPAD.REPEAT_RATE;
        this.navDir = dir;
      }
    }
    return this;
  }

  held(btn) {
    return this.now.has(btn);
  }

  justPressed(btn) {
    return this.down.has(btn);
  }

  justReleased(btn) {
    return this.up.has(btn);
  }

  get running() {
    return this.runToggled || this.held(PAD.LT);
  }
}
