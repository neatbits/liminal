// Interaktive hverdagsgjenstander (E), skjulte Surveyor-kassetter og ikke-evklidske «bak ryggen din»-skift i 3D.
import * as THREE from 'three';
import { PROP_INTERACTIONS } from '../gen/prop-interactions.js';
import { SURVEYOR_BY_DEPTH, INTRO_TAPE } from '../gen/surveyor-tapes.js';
import { introFullText } from '../gen/intro-subtitles.js';
import { getLanguage } from '../core/i18n.js';
import { posed } from './pose-cache.js';
import { noteAchievements } from './achievements.js';
import { switchClick } from '../audio/handling.js';
import { gateBuffer } from '../audio/gate.js';
import { playPhone } from '../audio/phone.js';
import { playTape } from '../audio/cassette-player.js';
import { EnvConsolePlay } from './env-console-play.js';
import { launchSodaCan } from './soda-cans.js';

const REACH = 2.0; // m: nær nok for å bruke hverdagsgjenstander og ta opp kassetter
const SHIFT_PAST = 6.5; // m: man må ha gått forbi stedet før tingen dukker opp bak ryggen
const frustum = new THREE.Frustum();
const matrix = new THREE.Matrix4();
const pt = new THREE.Vector3();

function nearProp(viewer, level, test) {
  if (!level) return null;
  const w = viewer.walk.walker;
  let best = null, bestD = REACH;
  for (const o of level.objects ?? []) {
    if (!test(o)) continue;
    const p = posed(level, o);
    const pad = Math.min(1.6, Math.max(p.w, p.d) * 0.45);
    const d = Math.hypot(p.x - w.x, p.z - w.z) - pad;
    if (d < bestD) [best, bestD] = [o, d];
  }
  return best;
}

const isWorldProp = (o) => PROP_INTERACTIONS[o.id] && !o.moment && !o.gate && !o.story && !o.ring && !o.broadcast && !o.shiftHidden;

/** Prompt for interaktive hverdagsgjenstander i alle gåmoduser (Editor, Daily, Tape hunt, Noclip, Pool Day …). */
export function promptWorldProp(viewer) {
  const prop = nearProp(viewer, viewer.walk.level, isWorldProp);
  if (!prop) return null;
  const e = viewer.walk.session?.touch ? 'Tap Use to' : 'E –';
  return `${e} ${PROP_INTERACTIONS[prop.id].prompt}`;
}

/** E på en interaktiv hverdagsgjenstand i gjeldende rom (fungerer i alle gåmoduser). */
export function useWorldProp(viewer, live = {}) {
  const prop = nearProp(viewer, viewer.walk.level, isWorldProp);
  if (!prop) return false;
  const spec = PROP_INTERACTIONS[prop.id];
  const item = prop.id === 'register' ? viewer.world?.objects?.items?.find((it) => it?.userData.object === prop) : null;
  const opened = item?.userData.registerRig ? item.userData.registerRig.toggle(prop.display ?? '0.00') : null;
  if (prop.id === 'soda') launchSodaCan(viewer, prop);
  if (viewer.walk.sound && viewer.audio?.ctx) {
    if (prop.id === 'register') {
      const buf = gateBuffer(viewer.audio, opened ? 'till' : 'click');
      if (buf) playPhone(viewer.audio, buf, 0, opened ? 0.55 : 0.35, 3600);
      else switchClick(viewer.audio, false);
    } else if (spec.sound === 'click' || spec.sound === 'beep') switchClick(viewer.audio, spec.sound === 'beep');
    else {
      const buf = gateBuffer(viewer.audio, spec.sound === 'bell' ? 'bell' : 'knock');
      if (buf) playPhone(viewer.audio, buf, 0, 0.45, spec.sound === 'splash' ? 1200 : 2800);
    }
  }
  const idx = (prop.uses ?? 0) % spec.lines.length;
  prop.uses = (prop.uses ?? 0) + 1;
  viewer.hud.flash(prop.id === 'register' && opened === false ? 'The cash drawer clicks shut.' : spec.lines[idx], 4800);
  noteAchievements(viewer, { propUsed: 1 }, live);
  return true;
}

export class NoclipProps {
  constructor(noclip) {
    this.noclip = noclip;
    this.envConsole = new EnvConsolePlay(noclip.ex.v);
  }

  get v() {
    return this.noclip.ex.v;
  }

  _level() {
    const z = this.noclip.zones;
    return this.noclip.run && z.active ? z.zone?.level ?? null : null;
  }

  _near(test) {
    return nearProp(this.v, this._level(), test);
  }

  /** Hver ramme: holder `shiftHidden`-ting skjult til man har gått forbi og ser bort – så står de plutselig bak deg. */
  update() {
    const zone = this.noclip.zones.zone;
    const items = zone?.world?.objects.items;
    if (!items || !this.noclip.run || !this.noclip.zones.active) return;
    const w = this.v.walk.walker;
    let ready = false;
    for (const item of items) {
      const o = item?.userData.object;
      if (!o?.shiftHidden) continue;
      if (o.shiftShown) continue;
      if (item.visible) {
        item.visible = false;
        if (item.userData.shadow) item.userData.shadow.visible = false;
      }
      if (w.x < o.x + SHIFT_PAST) continue;
      if (!ready) {
        this.v.camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(this.v.camera.projectionMatrix, this.v.camera.matrixWorldInverse));
        ready = true;
      }
      item.getWorldPosition(pt);
      pt.y += 0.6;
      if (!frustum.containsPoint(pt)) {
        o.shiftShown = true;
        item.visible = true;
        if (item.userData.shadow) item.userData.shadow.visible = true;
        noteAchievements(this.v, { shifted: 1 }, this.noclip._live());
      }
    }
  }

  prompt() {
    if (this.envConsole.active) return 'Drag sliders on the console · R – reset · E / Esc – step back';
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    const env = this._near((o) => o.envConsole);
    if (env) return `${e} use atmosphere console`;
    const intro = this._near((o) => o.introTape && !o.taken);
    if (intro) return `${e} play cassette · SIDE A (Play Me)`;
    const tape = this._near((o) => o.surveyor && !o.taken);
    if (tape) return `${e} play Surveyor tape ${SURVEYOR_BY_DEPTH.get(tape.surveyor)?.code ?? ''}`;
    return promptWorldProp(this.v);
  }

  /** E: åpner direkte 3D-kontroll av atmosfærekonsollen (nivå 12), spiller kassetter eller bruker en hverdagsgjenstand. */
  use() {
    const v = this.v;
    const env = this._near((o) => o.envConsole);
    if (env) {
      if (this.envConsole.active) { this.envConsole.exit(); return true; }
      const world = this.noclip.zones.zone?.world;
      const item = world?.objects?.items?.find((it) => it?.userData.object === env);
      return this.envConsole.enter(item, world);
    }
    const tape = this._near((o) => (o.introTape || o.surveyor) && !o.taken);
    if (tape) {
      tape.taken = true;
      const item = this.noclip.zones.zone.world?.objects.items.find((it) => it?.userData.object === tape);
      if (item) {
        item.visible = false;
        if (item.userData.shadow) item.userData.shadow.visible = false;
      }
      const info = tape.introTape ? INTRO_TAPE : SURVEYOR_BY_DEPTH.get(tape.surveyor);
      if (info) {
        if (tape.introTape) {
          if (v.walk.sound && v.audio) {
            v.hud.flash('▶ SIDE A · Play Me  (B – Walkman)', 4200);
            playTape(v.audio, info);
          } else {
            v.hud.flash(introFullText(getLanguage()), 12000);
          }
        } else {
          const subtitle = `${info.text}  (B – Walkman)`;
          if (v.walk.sound && v.audio) {
            v.hud.flash(subtitle, 14000);
            playTape(v.audio, info, {
              onStart: (dur) => v.hud.flash(subtitle, Math.max(9500, Math.round(dur * 1000 + 1600))),
            });
          } else {
            v.hud.flash(subtitle, 9500);
          }
        }
      }
      noteAchievements(v, { tape: info?.depth ?? tape.surveyor }, this.noclip._live());
      return true;
    }
    return useWorldProp(v, this.noclip._live());
  }
}
