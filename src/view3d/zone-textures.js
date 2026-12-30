// Teksturene til områdene man har gått fra i Noclip (view3d/zones.js). De er delt mellom verdenene og bufret (modellene i
// world/model-load.js og object-parts.js, temaene i textures/), så en verden som kastes, kan ikke kaste dem selv. Før ble de derfor
// liggende på skjermkortet hele turen: fra 160 til over 500 teksturer på 18 nivåer, og bildetiden økte til det dobbelte
// (scripts/measure-noclip-growth.mjs). Her tas de bort fra skjermkortet når ingen verden bruker dem lenger. Bildet beholdes i bufferet,
// og three.js laster det opp igjen når det trengs.
import { texturesOf } from '../world/texture-strips.js';

const STEP = 2; // teksturer per steg, så GPU-oppryddingen aldri lager et langt bilde
const PANORAMA = 2048; // px: himmelbildene går igjen gjennom hele turen og tar lang tid å laste opp

/** Kan teksturen lastes opp igjen fra bildet sitt (ikke render-mål, video og dybde), og er den verd å ta bort? */
function reloadable(t) {
  if (t.isRenderTargetTexture || t.isVideoTexture || t.isCubeTexture || t.isDepthTexture || !t.image) return false;
  return !(typeof HTMLImageElement !== 'undefined' && t.image instanceof HTMLImageElement && t.image.width >= PANORAMA);
}

export class ZoneTextures {
  constructor() {
    this.left = new Set(); // teksturer fra kastede områder som kanskje ikke er i bruk lenger
  }

  /** Før verdenen kastes: husk teksturene den brukte. */
  leave(world) {
    for (const t of texturesOf(world.group)) if (reloadable(t)) this.left.add(t);
  }

  /**
   * Et steg av oppryddingen under turen (list: områdene). Gir true når det er mer igjen. Et område som gjøres klart, har teksturer
   * oppe som ennå ikke står i noen verden: da ventes det til det er bygget.
   */
  step(list, scene) {
    if (!this.left.size) return false;
    if (list.some((zone) => zone?.warming)) return true;
    const roots = [scene];
    for (const zone of list) if (zone?.world?.group && zone.world.group.parent !== scene) roots.push(zone.world.group);
    return this.release(roots);
  }

  /** Tar bort noen av dem ingen av gruppene bruker. Gir true når det er flere igjen. */
  release(groups, max = STEP) {
    if (!this.left.size) return false;
    const used = new Set(groups.flatMap((group) => texturesOf(group)));
    let n = 0;
    for (const t of this.left) {
      if (n >= max) return true;
      this.left.delete(t);
      if (used.has(t)) continue; // området som bruker den, melder den fra når det selv kastes
      t.dispose();
      n++;
    }
    return false;
  }
}
