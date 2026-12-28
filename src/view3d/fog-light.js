// Tåken i gåmodus har temaets farge (view3d/look.js), men den lyser ikke av seg selv: der det er mørkt rundt deg (ingen
// lamper som når fram, strømbrudd), blir den mørk også. Ellers gløder alt langt borte i tåkefargen selv i bekmørke.
// Lyset der man står prøves fra det bakte lysfeltet på et 0,5 m-gitter (som view3d/nightmare.js), og fargen glir.
// Står man lenge i mørket med lykten av, kommer et hint om den (world/flash-hint.js).
import * as THREE from 'three';
import { FlashHint } from '../world/flash-hint.js';
import { UnderwaterFX } from './underwater.js';

const REF = 0.18; // lysstyrke i øyehøyde der tåken får full farge
const MIN = 0.04; // så mye av fargen er igjen i bekmørke
const EASE = 1.5; // per sekund
const SKY_FOG = new THREE.Color(); // tåken i landskapet ved gyllen time, skumring og natt: ganget med tidens lys

// f: blinkeverdiene når verdenen har egne (leiren i Noclip: lampene dimmet), ellers et snitt.
const lum = (s, f) => s[0] * 0.2126 + s[1] * 0.7152 + s[2] * 0.0722 + (f ? s[3] * f[0] + s[4] * f[1] + s[5] * f[2] + s[6] * f[3] : (s[3] + s[4] + s[5] + s[6]) * 0.5);

export class FogLight {
  constructor(viewer) {
    this.v = viewer;
    this.base = new THREE.Color();
    this.target = new THREE.Color();
    this.level = 1;
    this.hint = new FlashHint();
    this.underwater = new UnderwaterFX(viewer);
  }

  /** Tåkefargen slik temaet har den (view3d/look.js kaller denne når utseendet settes). */
  setBase(color) {
    this.target.copy(color);
    if (this.v.mode !== 'walk' || this.v.explorer?.busy || !this.v.explorer?.noclip.active) this.base.copy(color); // ellers: glir over (Noclip)
    this.apply();
  }

  update(dt) {
    const { walk, world } = this.v;
    const field = world?.field;
    if (!field) return;
    const w = walk.walker;
    const q = (n) => Math.round(n * 2) / 2;
    const here = lum(field.sample(q(w.x), q(w.floorY + 1.2), q(w.z), 0, 1, 0), world.flickerOverride ? world.flickNow : null);
    // Over byen (flyturen på Noclip 39, world/flight-world.js, og nivåene man går i byen: fogSky) lyser himmelen i disen, også ute
    // i lufta der ingen lamper når – og strømmen slukker ikke himmelen.
    const sky = world.flight || world.fogSky;
    const lit = sky ? 1 : Math.min(1, here / REF);
    const target = sky ? 1 : (MIN + (1 - MIN) * lit) * (walk.power ?? 1);
    this.level += (target - this.level) * Math.min(1, dt * EASE);
    this.base.lerp(this.target, Math.min(1, dt * EASE));
    this.underwater.update(dt);
    this.apply();
    const lamp = walk.flashlight;
    if (dt > 0 && this.hint.update(dt, { light: target, on: lamp.on, empty: lamp.limited && lamp.battery <= 0 })) {
      this.v.hud.flash(walk.session?.touch ? 'It’s dark. Tap Light for your flashlight.' : 'It’s dark. Press F for your flashlight.', 4500);
    }
  }

  apply() {
    const { scene } = this.v;
    scene.fog.color.copy(this.base).multiplyScalar(this.level);
    // Tiden på døgnet i landskapet (world/build.js setTime), eller disen over byen (world/flight-city.js cityFog: bare tåken, ikke lampene).
    const sky = this.v.world?.skyLight ?? this.v.world?.fogSky;
    if (sky && this.v.mode === 'walk') scene.fog.color.multiply(SKY_FOG.setRGB(...sky));
    scene.background.copy(scene.fog.color);
    this.underwater.applyFog();
  }
}
