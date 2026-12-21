// Omrisset av leiren på gulvet (view3d/camp-spot.js): når man er trøtt og «E – make camp here» står på skjermen, viser en stiplet,
// varm ramme hvor leiren kommer (feltet på 3 × 5 ruter i gen/camp-site.js), en ring der lykta blir og et svakt felt der teltet står.
// Det pulserer sakte og flytter seg med plassen; borte straks man ikke kan slå leir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SITE, axes } from '../gen/camp-site.js';
import { floorAt } from '../core/heights.js';

const COLOR = 0xffd6a0;
const DASH = 0.34, GAP = 0.2, WIDTH = 0.05; // m
const LIFT = 0.025; // m over gulvet

/** Et flatt rektangel (i xz) fra (x0, z0) til (x1, z1). */
function flat(x0, z0, x1, z1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  return g;
}

/** Stiplet ramme rundt feltet (u langs x, v langs z), i meter fra midten av lyktas rute. */
function frame() {
  const [u0, u1] = [SITE.U[0] - 0.5, SITE.U[1] + 0.5], [v0, v1] = [SITE.V[0] - 0.5, SITE.V[1] + 0.5];
  const parts = [];
  const side = (a0, a1, fixed, alongU) => {
    for (let a = a0; a < a1 - 0.05; a += DASH + GAP) {
      const b = Math.min(a1, a + DASH);
      parts.push(alongU ? flat(a, fixed - WIDTH / 2, b, fixed + WIDTH / 2) : flat(fixed - WIDTH / 2, a, fixed + WIDTH / 2, b));
    }
  };
  side(u0, u1, v0, true);
  side(u0, u1, v1, true);
  side(v0, v1, u0, false);
  side(v0, v1, u1, false);
  return mergeGeometries(parts);
}

const material = (opacity) => new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

export class CampGhost {
  constructor() {
    this.group = new THREE.Group();
    this.group.matrixAutoUpdate = false;
    this.group.renderOrder = 2;
    const ring = new THREE.RingGeometry(0.36, 0.46, 40);
    ring.rotateX(-Math.PI / 2);
    this.lines = new THREE.Mesh(mergeGeometries([frame(), ring]), material(0.5));
    this.tent = new THREE.Mesh(flat(1, -0.9, 3, 0.9), material(0.07)); // der teltet står (1,8 × 2 m, midt på u = 2)
    this.group.add(this.lines, this.tent);
    this.key = '';
    this.t = 0;
  }

  /** Vis omrisset for site i nivået (lokale koordinater i parent, områdets gruppe), eller skjul det (site null). */
  show(site, level, parent, dt) {
    if (!site || !parent) return this.hide();
    if (this.group.parent !== parent) parent.add(this.group);
    const key = `${site.x},${site.z},${site.rot}`;
    if (key !== this.key) {
      this.key = key;
      this.t = 0;
      const { d, s } = axes(site.rot);
      const m = this.group.matrix;
      m.makeBasis(new THREE.Vector3(d[0], 0, d[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s[0], 0, s[1]));
      m.setPosition(site.x + 0.5, floorAt(level, site.x, site.z) + LIFT, site.z + 0.5);
      this.group.matrixWorldNeedsUpdate = true;
    }
    this.t += dt;
    const k = Math.min(1, this.t * 3) * (0.75 + 0.25 * Math.sin(this.t * 2.4)); // tones inn, og puster
    this.lines.material.opacity = 0.5 * k;
    this.tent.material.opacity = 0.07 * k;
    this.group.visible = true;
  }

  hide() {
    this.group.visible = false;
    this.key = '';
  }

  dispose() {
    this.group.removeFromParent();
    for (const mesh of [this.lines, this.tent]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
