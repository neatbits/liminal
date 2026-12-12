// Fysiske sanse-regler på utvalgte Noclip-nivåer (gen/noclip-mutations.js):
//   level.followLights — taklysene er delt i fire lengdebånd langs x (world/lighting.js); båndet du går i (og neste rett foran)
//                        klikker på med et mykt reléklikk, mens båndene bak deg slukker til dunkelt mørke.
import { FLICKER_GROUPS } from '../world/lighting.js';
import { switchClick } from '../audio/handling.js';

export class NoclipSense {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.pinned = false;
    this.lit = Array(FLICKER_GROUPS).fill(false);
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
  }

  update() {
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
    this.pinned = true;
    for (let g = 0; g < FLICKER_GROUPS; g++) {
      const center = (g + 0.5) * bandW;
      const on = Math.abs(px - center) <= bandW * 0.68;
      if (!first && on !== this.lit[g] && v.walk.sound && v.audio) switchClick(v.audio, on);
      this.lit[g] = on;
      const val = on ? 1 : 0.04;
      v.flicker.pin(g, val);
      v.flicker.values[g] = val;
    }
  }
}
