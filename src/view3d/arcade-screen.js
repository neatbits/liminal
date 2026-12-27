// Skjermen på en arkademaskin mens man spiller (view3d/arcade-play.js): et lerret i en flate rett over skjermbildet på modellen, og
// `pen`-en spillene tegner med (core/arcade/kit.js). Målene er tatt fra modellen: skjermflaten i arcade_machine_2.glb × scale.
import * as THREE from 'three';
import { W, H } from '../core/arcade/kit.js';

const PX = 2; // piksler på lerretet per spillpiksel
/** Skjermen i gjenstandens egne mål (m, forsiden mot +z, y fra modellens laveste punkt som positurens y): midten, størrelsen og hellingen. */
export const SCREEN = { Y: 1.5985, Z: -0.1058, W: 0.585, H: 0.496, TILT: 0.508, OUT: 0.004 };

/** Tegneredskapene på et 2D-lerret: alt i spillets mål (W × H). */
export function penFor(g) {
  return {
    rect(x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); },
    line(x0, y0, x1, y1, color, width = 1) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    },
    /** stroke > 0: bare omrisset, så tykt. */
    circle(x, y, r, color, stroke = 0) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.stroke(); } else { g.fillStyle = color; g.fill(); }
    },
    poly(points, color) {
      g.fillStyle = color;
      g.beginPath();
      points.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    },
    text(str, x, y, size, color, align = 'center') {
      g.fillStyle = color;
      g.textAlign = align;
      g.font = `bold ${size}px "Courier New", monospace`;
      g.fillText(str, x, y, W - 8);
    },
  };
}

export class ArcadeScreen {
  /** @param pose gjenstandens positur (core/object-pose.js), scale: o.scale */
  constructor(pose, scale = 1) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [W * PX, H * PX];
    const g = canvas.getContext('2d');
    g.scale(PX, PX);
    this.pen = penFor(g);
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.W, SCREEN.H), new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false, fog: false }));
    this.mesh.position.set(0, SCREEN.Y + Math.sin(SCREEN.TILT) * SCREEN.OUT, SCREEN.Z + Math.cos(SCREEN.TILT) * SCREEN.OUT);
    this.mesh.rotation.x = -SCREEN.TILT;
    this.group = new THREE.Group();
    this.group.name = 'arcadeScreen';
    this.group.position.set(pose.x, pose.y, pose.z);
    this.group.rotation.y = (-pose.rot * Math.PI) / 2 + pose.yaw;
    this.group.scale.setScalar(scale);
    this.group.add(this.mesh);
  }

  /** Tegner kabinettet; power (0–1): strømmen – uten den er skjermen svart. */
  draw(cabinet, power) {
    cabinet.draw(this.pen);
    this.map.needsUpdate = true;
    this.mesh.material.color.setScalar(power);
  }

  dispose() {
    this.group.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.map.dispose();
  }
}
