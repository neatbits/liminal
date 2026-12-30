// Fysiske 3D-effekter for de 15 interaktive øyeblikkene i Noclip (view3d/noclip-moments.js):
// – utskrevet billett / kvittering / boardingkort som glir rykkvis ut av sprekken (feedTicket)
// – volumetrisk lyskjegle + punktlys for kinoprojektor (28), modellby (38), møbelbutikk-lampe (48),
//   operasjonslampe (53) og forsterket havnelys (78)
// – roterende vaskebørster og hevende bom på bilvasken (4)
import * as THREE from 'three';
import { FACING } from '../core/object-pose.js';

// 3, 4 og 49 bruker ticket_machine.glb (scale 1.15): «TICKETS»-luken sitter i (x = -0.165, y = 0.985, z = 0.187).
const CARD_SLOT = { slotY: 0.985, front: 0.187, side: 0.165, out: 0.068, size: [0.082, 0.15] };
export const TICKET_STYLE = {
  3:  { ...CARD_SLOT, stripe: '#2272a8', take: 'take the ticket' },
  4:  { ...CARD_SLOT, stripe: '#2f7fc0', take: 'take the receipt' },
  25: { stripe: '#b86a24', slotY: 0.96, out: 0.22, take: 'take the boarding pass' },
  48: { stripe: '#c8a838', slotY: 0.96, out: 0.20, size: [0.10, 0.18], take: 'take the receipt' },
  49: { ...CARD_SLOT, stripe: '#2e6b54', take: 'take the parking ticket' },
  62: { stripe: '#2b8a58', slotY: 0.96, out: 0.22, take: 'take the boarding pass' },
  91: { stripe: '#b84a32', slotY: 0.96, out: 0.22, take: 'take the cable car pass' },
};

function ticketTexture(stripe = '#1e5b88') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#faf5e4';
  g.fillRect(0, 0, 128, 192);
  g.fillStyle = stripe;
  g.fillRect(0, 0, 128, 34);
  g.fillStyle = '#2a2822';
  for (let y = 50; y <= 130; y += 16) g.fillRect(14, y, y % 32 ? 96 : 68, 6);
  // Strekkode nederst på lappen.
  for (let x = 16; x < 112; x += 5) g.fillRect(x, 150, (x * 7) % 3 ? 2 : 4, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * En fysisk billett / kvittering som mates rykkvis ut fra forsiden av en automat, skranke eller kasse.
 * @returns {{ update(dt): boolean, dispose() }}
 */
export function feedTicket(world, pose, { stripe = '#1e5b88', slotY = 1.0, front = null, out = 0.22, side = 0, size = [0.13, 0.21], tilt = 0.44, onReady = null } = {}) {
  const [fx, fz] = FACING[pose.rot & 3];
  const [rx, rz] = [-fz, fx]; // venstre sett forfra (høyre fra automatens side)
  const halfFront = front ?? (Math.abs(fx) * ((pose.w ?? 0.5) / 2) + Math.abs(fz) * ((pose.d ?? 0.5) / 2) - 0.02);
  const tex = ticketTexture(stripe);
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'momentTicket';
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = Math.atan2(fx, fz);
  mesh.rotation.x = tilt;
  world.group.add(mesh);

  const yBase = pose.y + slotY;
  const place = (u) => {
    const along = halfFront + u * out;
    mesh.position.set(
      pose.x + fx * along + rx * side,
      yBase - Math.sin(tilt) * u * out,
      pose.z + fz * along + rz * side,
    );
  };
  place(0);
  let t = 0, done = false;
  const dur = 1.15;
  const steps = 6;
  return {
    update(dt) {
      if (done) return true;
      t = Math.min(dur, t + dt);
      const step = dur / steps;
      const k = Math.floor(t / step);
      const f = (t % step) / step;
      place(Math.min(1, (k + Math.min(1, f * 2.4)) / steps));
      if (t >= dur) { done = true; onReady?.(); }
      return done;
    },
    dispose() {
      done = true;
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      tex.dispose();
    },
  };
}

/**
 * Volumetrisk lyskjegle + varmt/skarpt punktlys mellom `from` og `to` (kinoprojektor 28, operasjonslampe 53).
 * To myke konsentriske kjegler med lengde-gradient gir ekte støvete lysstråle uten harde kanter.
 * @returns {{ update(dt): void, dispose() }}
 */
export function createLightBeam(world, { from, to, radius = 2.6, topRadius = 0, color = 0xfff4d6, opacity = 0.14, light = 0, flicker = false, fadeDist = 0 }) {
  const group = new THREE.Group();
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.2, dir.length());
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  const col = new THREE.Color(color);
  // Myk volumetrisk shader: myk Fresnel-uttoning langs sidekantene + jevn uttoning mot lerretet (ingen harde kjeglekanter!).
  const makeMat = (op) => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: col }, uOpacity: { value: op }, uFade: { value: fadeDist } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying float vDist; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vDist=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; uniform float uFade; varying vec2 vUv; varying vec3 vN; varying float vDist;
      void main(){ float edge=pow(abs(vN.z), 1.85); float along=smoothstep(0.0, 0.38, vUv.y)*smoothstep(1.0, 0.88, vUv.y);
      float haze=uFade > 0.0 ? exp(-pow(vDist / uFade, 2.0)) : 1.0;
      gl_FragColor=vec4(uColor, uOpacity * edge * along * haze); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
  });
  const layers = [[radius * 0.72, topRadius * 0.72, opacity * 0.9], [radius, topRadius, opacity * 0.45]];
  const meshes = layers.map(([r, tr, op]) => {
    const geo = new THREE.CylinderGeometry(tr, r, len, 32, 1, true);
    geo.translate(0, -len / 2, 0);
    const mat = makeMat(op);
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(a);
    m.quaternion.copy(q);
    group.add(m);
    return { geo, mat, base: op };
  });

  let pt = null;
  if (light > 0) {
    pt = new THREE.PointLight(color, light, len * 1.4, 1.4);
    pt.position.copy(b).lerp(a, 0.12);
    group.add(pt);
  }
  world.group.add(group);
  let time = 0;
  return {
    update(dt) {
      if (!flicker) return;
      time += dt;
      const f = 0.92 + 0.08 * Math.sin(time * 24) * Math.cos(time * 9.3);
      for (const m of meshes) m.mat.uniforms.uOpacity.value = m.base * f;
      if (pt) pt.intensity = light * f;
    },
    dispose() {
      group.removeFromParent();
      for (const m of meshes) { m.geo.dispose(); m.mat.dispose(); }
    },
  };
}

/** Varme, myke lysstråler fra takarmaturene ned i disen langs midtgangen på nivå 50 (ingen svevende kuler). */
export function createStackLights(world, level) {
  const midRow = level.h >> 1, midZ = midRow + 0.5;
  const xs = [];
  for (let x = 20; x <= level.w - 20; x += 12) {
    const lx = [x, x + 3, x - 3].find((k) => level.lights[midRow * level.w + k] === 1);
    if (lx) xs.push(lx + 0.5);
  }
  const beams = xs.map((x) => createLightBeam(world, {
    from: [x, level.height - 0.12, midZ], to: [x, 0.25, midZ],
    radius: 1.35, color: 0xffe2a8, opacity: 0.055, fadeDist: 22,
  }));
  return { dispose() { for (const b of beams) b.dispose(); } };
}

/** Glir sømløst mellom dag og natt utenfor på nivå 59 (world/build.js setNight). */
export function createNightShift(world, to, dur = 2.2) {
  const from = world.nightK ?? 0;
  let t = 0;
  return {
    update(dt) {
      if (t >= dur) return;
      t = Math.min(dur, t + dt);
      const u = t / dur, s = u * u * (3 - 2 * u);
      world.setNight?.(from + (to - from) * s);
    },
    dispose() {},
  };
}

/** Varmt lokalt glødelys + synlig lyskule (modellbyen 38, $34-lampen 48, havnelyset 78). */
export function createWarmGlow(world, { at, color = 0xffd27a, intensity = 2.4, distance = 14, orb = 0.35 }) {
  const group = new THREE.Group();
  group.position.set(...at);
  const pt = new THREE.PointLight(color, intensity, distance, 1.4);
  group.add(pt);
  const geometry = new THREE.SphereGeometry(orb, 14, 10);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sphere = new THREE.Mesh(geometry, material);
  group.add(sphere);
  world.group.add(group);
  let t = 0;
  return {
    update(dt) {
      t += dt;
      const p = 0.94 + 0.06 * Math.sin(t * 3.1);
      pt.intensity = intensity * p;
      sphere.scale.setScalar(0.95 + 0.08 * Math.sin(t * 2.4));
    },
    dispose() {
      group.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Animerer bilvaskportalen (sidebørster spinner, toppvals spinner og går opp og ned) og bommen på nivå 4. */
export function createWashMotion(world) {
  const items = world.objects?.items ?? [];
  const rigs = items.map((it) => it?.userData.washRig).filter(Boolean);
  const brushes = items.filter((it) => it?.userData.object?.id === 'washbrush');
  const gates = items.filter((it) => it?.userData.object?.id === 'boomgate');
  let t = 0;
  return {
    update(dt) {
      t += dt;
      const ramp = Math.min(1, t / 0.9);
      const spin = ramp * 5.6;
      for (const r of rigs) {
        if (r.left) r.left.rotation.y += spin * dt;
        if (r.right) r.right.rotation.y -= spin * dt;
        if (r.crown) {
          r.crown.rotation.x += spin * 1.15 * dt;
          // Toppvalsen senkes mykt ned mot biltaket og løftes opp igjen i jevn vaskesyklus.
          r.crown.position.y = r.crownBaseY - (0.5 - 0.5 * Math.cos(Math.max(0, t - 0.4) * 1.15)) * 0.72 * ramp;
        }
      }
      for (const b of brushes) b.rotation.y += spin * dt;
      const lift = Math.min(1, t / 1.4);
      for (const g of gates) {
        g.userData.baseY ??= g.position.y;
        g.position.y = g.userData.baseY + lift * 1.15;
      }
    },
    dispose() {},
  };
}
