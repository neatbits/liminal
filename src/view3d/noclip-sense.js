// Fysiske sanse-regler på utvalgte Noclip-nivåer (gen/noclip-mutations.js):
//   level.followLights — taklysene er delt i fire lengdebånd langs x (world/lighting.js); båndet du går i (og neste rett foran)
//                        klikker på med et mykt reléklikk, mens båndene bak deg slukker til dunkelt mørke.
//   level.lightsBreathe — i tillegg: står man stille, blafrer båndet bak en opp og legger seg igjen (world/follow-breath.js).
import { FLICKER_GROUPS } from '../world/lighting.js';
import { switchClick } from '../audio/handling.js';
import { FollowBreath } from '../world/follow-breath.js';

export class NoclipSense {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.pinned = false;
    this.lit = Array(FLICKER_GROUPS).fill(false);
    this.breath = new FollowBreath();
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    if (this.pinned) {
      for (let g = 0; g < FLICKER_GROUPS; g++) this.v.flicker.pin(g, null);
      this.pinned = false;
    }
    this.lit.fill(false);
    this.breath.reset();
  }

  update(dt = 0) {
    const { run, zones } = this.noclip;
    const level = run && zones.active ? zones.zone?.level : null;
    if (!level?.followLights) {
      if (this.pinned) this.reset();
      return;
    }
    const v = this.v;
    const w = Math.max(1, level.w);
    const bandW = w / FLICKER_GROUPS;
    const px = v.walk.walker.x;
    const first = !this.pinned;
    const band = (x) => Math.min(FLICKER_GROUPS - 1, Math.max(0, Math.floor(x / bandW)));
    const breath = level.lightsBreathe && !v.walk.paused ? this.breath.step(dt, px, v.walk.walker.z, band, FLICKER_GROUPS) : null;
    this.pinned = true;
    for (let g = 0; g < FLICKER_GROUPS; g++) {
      const center = (g + 0.5) * bandW;
      const on = Math.abs(px - center) <= bandW * 0.68;
      if (!first && on !== this.lit[g] && v.walk.sound && v.audio) switchClick(v.audio, on);
      this.lit[g] = on;
      const val = on ? 1 : breath?.band === g ? breath.value : 0.04;
      v.flicker.pin(g, val);
      v.flicker.values[g] = val;
    }
  }
}
