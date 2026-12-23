// «Synes dette?» – et spørsmål til skjermkortet (occlusion query): usynlige esker tegnes etter alt som dekker, og svaret på om noen
// piksel av dem slapp forbi veggene, kommer et par bilder senere. Eskene er derfor litt større enn det de står for. Brukes av vannet
// (world/water/visible.js) og nabonivåene i Noclip (view3d/zone-sight.js). Bare et ferskt nei teller; ellers regnes det som synlig:
// utenfor synsfeltet (da spørres det ikke), rett etter at noe er bygget, og fra andre kameraer (speil, prober).
import * as THREE from 'three';

const STALE = 250; // ms: et eldre svar gjelder ikke
const LOST = 2000; // ms uten svar: konteksten kan være tapt – spør på nytt med et nytt spørsmål
const MISSES = 3; // sammenhengende 0-svar før noe skjules (hindrer 1-rammes blinking ved kanter/snur)

/** Én geometri av esker [x0, y0, z0, x1, y1, z1]. */
export function boxesGeometry(boxes) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const { array } = box.attributes.position;
  const pos = [], index = [];
  for (const [x0, y0, z0, x1, y1, z1] of boxes) {
    const base = pos.length / 3;
    for (let k = 0; k < array.length; k += 3) pos.push(array[k] < 0 ? x0 : x1, array[k + 1] < 0 ? y0 : y1, array[k + 2] < 0 ? z0 : z1);
    for (const i of box.index.array) index.push(base + i);
  }
  box.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  return geometry;
}

export class Sight {
  /** order: tegnes etter alt med lavere renderOrder. */
  constructor(boxes, order) {
    this.camera = null; // hovedkameraet: bare det spør
    this.query = null;
    this.pending = false;
    this.seen = true;
    this.misses = 0;
    this.at = -Infinity; // når svaret kom
    this.mesh = new THREE.Mesh(boxesGeometry(boxes), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.name = 'sight';
    this.mesh.renderOrder = order;
    this.mesh.userData.noClip = true;
    this.mesh.onBeforeRender = (renderer, scene, camera) => this._ask(renderer, camera);
    this.mesh.onAfterRender = () => this._asked();
  }

  _ask(renderer, camera) {
    if (camera !== this.camera) return;
    const gl = (this.gl = renderer.getContext());
    if (this.pending) this._read();
    if (this.pending) return;
    this.query ??= gl.createQuery();
    if (!this.query) return;
    gl.beginQuery(gl.ANY_SAMPLES_PASSED, this.query);
    this.asking = true;
  }

  _asked() {
    if (!this.asking) return;
    this.gl.endQuery(this.gl.ANY_SAMPLES_PASSED);
    this.asking = false;
    this.pending = true;
    this.askedAt = performance.now();
  }

  _read() {
    const { gl } = this;
    if (gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)) {
      const hit = Boolean(gl.getQueryParameter(this.query, gl.QUERY_RESULT));
      this.misses = hit ? 0 : this.misses + 1;
      this.seen = hit || this.misses < MISSES;
      this.at = performance.now();
      this.pending = false;
    } else if (performance.now() - this.askedAt > LOST) {
      this.query = null;
      this.pending = false;
    }
  }

  /** Nullstiller svaret til synlig (f.eks. når kameraet er i eller helt ved skjøten). */
  reset() {
    this.seen = true;
    this.misses = 0;
    this.at = -Infinity;
  }

  /** Skjult for hovedkameraet, etter et ferskt svar? */
  get hidden() {
    return !this.seen && performance.now() - this.at < STALE;
  }

  dispose() {
    if (this.query) this.gl.deleteQuery(this.query);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
