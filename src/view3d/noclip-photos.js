// Bildene i Noclip i gåmodus (gen/noclip-photos.js): på noen nivåer tas det stille et lite bilde av det man ser, et stykke inn i
// nivået; på et senere nivå henger det i en ramme (world.objects.setPhoto). Bildene lagres små (JPEG i localStorage) så de er der
// når man fortsetter turen; en ny tur begynner uten. Feil ved lagring er stille – bildene er pynt, ikke fremgang. Testturer lagrer
// ingenting. Uten bilde viser rammen et blekt, nesten hvitt fotografi (world/object-shader.js PHOTO).
import * as THREE from 'three';
import { PHOTO, photoFrom, takesPhoto, viewDepth } from '../gen/noclip-photos.js';
import { loadNoclipPhotos, saveNoclipPhotos } from '../core/storage.js';

function snapshotCanvas(v) {
  v.postfx.render(v.time);
  const src = v.renderer.domElement;
  const [W, H] = PHOTO.SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const s = Math.max(W / src.width, H / src.height);
  const [sw, sh] = [W / s, H / s];
  ctx.filter = 'sepia(0.22) saturate(0.85) contrast(0.9) brightness(1.08)';
  ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, W, H);
  ctx.filter = 'none';
  const fade = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65); // mørkere i hjørnene, som et gammelt bilde
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, 'rgba(30, 20, 10, 0.35)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, H);
  return canvas;
}

/** Det man ser nå, som et lite, falmet fotografi (JPEG som data-URL). Tegnes rett etter en ny ramme (bufferet varer én oppgave). */
export function snapshot(v) {
  return snapshotCanvas(v).toDataURL('image/jpeg', 0.72);
}

/** Asynkron JPEG-koding (canvas.toBlob) så hovedtråden ikke blokkeres i ~50 ms midt i gåingen. */
export function snapshotAsync(v) {
  const canvas = snapshotCanvas(v);
  if (typeof canvas.toBlob !== 'function' || typeof FileReader !== 'function') {
    return Promise.resolve(canvas.toDataURL('image/jpeg', 0.72));
  }
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(null);
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    }, 'image/jpeg', 0.72);
  });
}

export class NoclipPhotos {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.images = {}; // nivå → data-URL
    this.textures = new Map(); // nivå → tekstur
    this.save = false;
    this._here(null);
  }

  get v() {
    return this.noclip.ex.v;
  }

  /** Ved starten av en tur. fresh: en ny tur (bildene fra forrige er borte); save: false for testturer. */
  start({ fresh, save }) {
    this.save = save;
    this.images = fresh || !save ? {} : loadNoclipPhotos();
    if (fresh && save) saveNoclipPhotos({});
    for (const t of this.textures.values()) t.dispose();
    this.textures.clear();
    this._here(null);
  }

  _here(depth) {
    this.depth = depth;
    this.t = 0;
    this.walked = 0;
    this.last = null;
  }

  _texture(from) {
    if (!this.images[from]) return null;
    if (!this.textures.has(from)) {
      const image = new Image();
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      image.onload = () => (texture.needsUpdate = true);
      image.src = this.images[from];
      this.textures.set(from, texture);
    }
    return this.textures.get(from);
  }

  /** Hver ramme: tar bildet når det er tid, og setter bildene i rammene i områdene som er bygget. */
  update(dt) {
    const { run, zones } = this.noclip;
    if (!run || !zones.active) return;
    for (const zone of zones.list) {
      const world = zone?.world;
      if (!world?.objects?.setPhoto || world.photoShown) continue;
      const o = zone.level.objects.find((q) => q.id === 'photo');
      world.photoShown = true;
      if (o) world.objects.setPhoto(this._texture(o.from));
    }
    const depth = zones.c + 1;
    if (depth !== this.depth) this._here(depth);
    const w = this.v.walk.walker;
    if (this.v.walk.paused || this.noclip.ex.busy) return;
    if (this.last) this.walked += Math.hypot(w.x - this.last[0], w.z - this.last[1]);
    this.last = [w.x, w.z];
    this.t += dt;
    if (!takesPhoto(depth) || this.images[depth] || this.capturing || this.t < PHOTO.AFTER || this.walked < PHOTO.MOVED) return;
    if (w.x > zones.zone.level.w - 14) return; // ikke ta bilde rett ved skjøten til neste nivå
    if (viewDepth(zones.zone.level, w.x, w.z, w.yaw) < PHOTO.DEPTH) return; // ikke rett i en vegg: venter til man ser ut i rommet
    this.capturing = true;
    snapshotAsync(this.v).then((url) => {
      this.capturing = false;
      if (!url || !this.noclip.run) return;
      this.images[depth] = url;
      if (this.save) saveNoclipPhotos(this.images);
      // Et område som allerede er bygget med rammen for dette bildet (man gikk tilbake), får det neste gang det vises.
      for (const zone of zones.list) if (zone?.world && photoFrom(zones.list.indexOf(zone) + 1) === depth) zone.world.photoShown = false;
    });
  }
}
