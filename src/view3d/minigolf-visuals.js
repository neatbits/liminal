// Visuelle hjelpere for minigolf-putteren (view3d/minigolf-putter.js):
// 3D-putter i hånda, 3D-siktemekanisme på filten (ring + 7 prikker + pilspiss) og HUD-kraftmåler.
import * as THREE from 'three';

export const AIM_DOTS = 7;

export function buildPutterMesh() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.01, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: '#d8dee4', metalness: 0.78, roughness: 0.25 }),
  );
  shaft.position.set(0, 0.05, 0);
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.013, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: '#2b221e', roughness: 0.85 }),
  );
  grip.position.set(0, 0.34, 0);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.032, 0.038),
    new THREE.MeshBasicMaterial({ color: '#36f6ff' }),
  );
  head.position.set(-0.04, -0.31, 0);
  g.add(shaft, grip, head);
  g.position.set(0.28, -0.32, -0.46);
  g.rotation.set(0.22, -0.18, 0.14);
  g.visible = false;
  return g;
}

/** Tydelig 3D-siktemekanisme på filten: ring rundt ballen, 7 lysende prikker og 3D-pilspiss. */
export function buildAimGuide() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#fff6d6', transparent: true, opacity: 0.92, depthTest: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.068, 0.095, 24).rotateX(-Math.PI / 2), mat);
  ring.renderOrder = 10;
  group.add(ring);
  const dotGeo = new THREE.CircleGeometry(0.032, 12).rotateX(-Math.PI / 2);
  const dots = [];
  for (let k = 0; k < AIM_DOTS; k++) {
    const m = new THREE.Mesh(dotGeo, mat);
    m.renderOrder = 10;
    group.add(m);
    dots.push(m);
  }
  const tipGeo = new THREE.ConeGeometry(0.075, 0.18, 3).rotateX(-Math.PI / 2);
  const tip = new THREE.Mesh(tipGeo, mat);
  tip.renderOrder = 10;
  group.add(tip);
  group.visible = false;
  return { group, mat, dots, tip, geos: [ring.geometry, dotGeo, tipGeo] };
}

/** Diskret HUD-kraftmåler nederst på skjermen mens man lader et putt. */
export function buildPowerMeter(parent) {
  if (!parent || typeof document === 'undefined') return null;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:absolute;left:50%;bottom:108px;transform:translateX(-50%);width:190px;pointer-events:none;display:none;text-align:center;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:0.12em;color:#f8f3e4;text-shadow:0 1px 3px rgba(0,0,0,0.75);';
  const lbl = document.createElement('div');
  lbl.textContent = 'PUTT POWER';
  lbl.style.marginBottom = '5px';
  const track = document.createElement('div');
  track.style.cssText = 'height:8px;border-radius:99px;background:rgba(16,22,20,0.68);border:1px solid rgba(255,244,214,0.45);overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.4);';
  const fill = document.createElement('div');
  fill.style.cssText = 'height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#52d17c,#f3c74d,#ef6248);';
  track.append(fill);
  wrap.append(lbl, track);
  parent.append(wrap);
  return { wrap, fill };
}
