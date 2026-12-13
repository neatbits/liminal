// Trappeoppgangene ned i The Descent (gen/descent-stairs.js): bak hver dør til ingensteds en trapp som forsvinner ned i mørket,
// med en egen ståldør (view3d/descent-door.js; bladet i 3D-bygget er av, level.ownLeaves). E ved døren: er kassettene funnet, svinger døren opp, man
// føres gjennom og et stykke ned trappen mens bildet blir svart, og neste nivå begynner øverst i trappen ned fra taket. Låst: som
// de andre dørene i kassettjakten (view3d/tape-hunt.js). Gåmodus overlater gåeren hit mens man går ned (walkmode.stairsDown).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR_HEIGHT, TILE, getTile } from '../core/level.js';
import { withFlash } from '../world/flashlight.js';
import { STEEL_DOOR, leafGeometry, frameGeometry, flashByColor, signTexture } from './descent-door.js';

/** Trappen bak døren: trinn (antall, opptrinn, inntrinn, bredde), og nedgangen (fart m/s, når neste nivå begynner, s). */
export const STAIRWELL = { STEPS: 12, RISE: 0.2, TREAD: 0.3, WIDTH: 0.96, HEAD: 2.2, LANDING: 1.2 };
const GO = { OPEN: 0.7, SPEED: 1.3, LEAVE: 1.9, WAIT: 1300, STEP: 0.42, REACH: 1.4 };
const CONCRETE = [0.46, 0.45, 0.42];

const smooth = (t) => t * t * (3 - 2 * t);
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

/** En boks i trappens rammeverk (r på tvers, y opp, f innover): fargen, skyggelagt etter hvilken vei siden vender (trinnene ses). */
function box(parts, [r0, r1], [y0, y1], [f0, f1], color) {
  const g = new THREE.BoxGeometry(r1 - r0, y1 - y0, f1 - f0).translate((r0 + r1) / 2, (y0 + y1) / 2, (f0 + f1) / 2);
  const nm = g.attributes.normal.array;
  const n = g.attributes.position.count;
  // Oversiden lysest, så sidene, så det som vender mot døren (opptrinnene), mørkest under.
  const face = (i) => (nm[i * 3 + 1] > 0.5 ? 1 : nm[i * 3 + 1] < -0.5 ? 0.6 : nm[i * 3 + 2] < -0.5 ? 0.5 : 0.78);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, k) => color[k % 3] * face(Math.floor(k / 3))), 3));
  parts.push(g);
}

/** Trappen bak en dør: geometrien i rammeverket, mørkere innover (lyset fra rommet når ikke langt ned). */
function stairwellGeometry(light) {
  const { STEPS, RISE, TREAD, WIDTH, HEAD, LANDING } = STAIRWELL;
  const parts = [];
  const w = WIDTH / 2;
  const floor = -STEPS * RISE - 0.3;
  // Lyset fra rommet faller inn gjennom døren og dør ut nedover, til svart nederst (litt lys ved døren også i mørke rom: trinnene skal ses).
  const shade = (f) => CONCRETE.map((c, k) => c * Math.max(0.16, light[k]) * Math.exp(-0.32 * Math.max(0, f - 1)));
  for (let k = 0; k <= STEPS; k++) {
    const f0 = 1 + k * TREAD;
    const f1 = k < STEPS ? f0 + TREAD : f0 + LANDING; // det siste er reposet nederst
    const top = -Math.min(k + 1, STEPS) * RISE;
    const roof = top + RISE + HEAD;
    const c = shade((f0 + f1) / 2);
    box(parts, [-w, w], [floor, top], [f0, f1], c); // trinnet (eller reposet)
    box(parts, [-w, w], [roof, roof + RISE + 0.12], [f0, f1], c.map((v) => v * 0.8)); // taket, i trapper som trinnene (tett mellom dem)
    for (const s of [-1, 1]) box(parts, s < 0 ? [-w - 0.12, -w] : [w, w + 0.12], [floor, roof + RISE + 0.12], [f0, f1], c.map((v) => v * 0.9));
  }
  box(parts, [-w - 0.12, w + 0.12], [DOOR_HEIGHT, HEAD + 0.3], [1, 1.06], shade(1)); // over døråpningen, opp til trappens tak
  const end = 1 + STEPS * TREAD + LANDING;
  box(parts, [-w - 0.12, w + 0.12], [floor, (2 - STEPS) * RISE + HEAD + 0.12], [end, end + 0.12], shade(end).map((v) => v * 0.7)); // veggen nederst
  return mergeGeometries(parts);
}

export class DescentStairs {
  /** @param explorer view3d/explore.js */
  constructor(explorer) {
    this.ex = explorer;
    this.group = new THREE.Group();
    this.group.name = 'descent-stairs';
    explorer.v.scene.add(this.group);
    this.items = [];
    this.going = null; // nedgangen: { s, t, from, handed, stepIn }
    explorer.v.walk.stairsDown = this;
  }

  get active() {
    return this.going !== null;
  }

  /** Dørene og trappene i nivået (level.downStairs). field: lyset, til fargen ved døren. depth: nivået man er på (skiltet). */
  place(level, field, depth) {
    this.clear();
    for (const s of level.downStairs ?? []) {
      const out = s.out;
      const r = [out[1], -out[0]]; // på tvers (høyrehendt: r × opp = inn)
      const face = [s.x + 0.5 - out[0] * 0.5, s.z + 0.5 - out[1] * 0.5]; // midt på døråpningen, på rommets side
      const L = field.sample(face[0] - out[0] * 0.05, 1.2, face[1] - out[1] * 0.05, -out[0], 0, -out[1]); // på veggen, mot rommet
      const light = [L[0], L[1], L[2]].map((v) => Math.min(1.2, v));
      const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(r[0], 0, r[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(out[0], 0, out[1]));
      basis.setPosition(face[0], 0, face[1]);
      const well = withFlash(new THREE.MeshBasicMaterial({ vertexColors: true }), CONCRETE);
      const mesh = new THREE.Mesh(stairwellGeometry(light), well);
      mesh.applyMatrix4(basis);
      // Bladet: dreid om hengslet (som world/doors.js leafPose), lukket i veggflaten på rommets side.
      const A = s.pz ? [1, 0] : [0, 1];
      const along = s.hinge ? -1 : 1;
      const a0 = s.pz ? s.x : s.z;
      const ha = s.hinge ? a0 + 1 - 0.03 : a0 + 0.03;
      const u = [A[0] * along, A[1] * along];
      const hingeAt = s.pz ? [ha, face[1]] : [face[0], ha];
      // Bladets lokale z er (−u_z, u_x) når x ligger langs u: rommets side er der den peker mot rommet (−out).
      const room = Math.sign(u[1] * out[0] - u[0] * out[1]) || 1;
      const doorMat = flashByColor(new THREE.MeshBasicMaterial({ vertexColors: true }));
      const pivot = new THREE.Group();
      pivot.add(new THREE.Mesh(leafGeometry(room), doorMat));
      pivot.position.set(hingeAt[0], 0.01, hingeAt[1]);
      const closed = Math.atan2(-u[1], u[0]); // lokal x (bladet) langs u
      const open = Math.atan2(-out[1], out[0]); // åpen: inn mot trappen
      pivot.rotation.y = closed;
      const frame = new THREE.Mesh(frameGeometry(), doorMat);
      frame.applyMatrix4(basis);
      // Skiltet på veggen ved låsen (eller ved hengslet, om døren står i et hjørne der): nivået trappen fører ned til.
      const map = signTexture(depth + 1);
      const signMat = flashByColor(new THREE.MeshBasicMaterial({ map }), 'sampledDiffuseColor.rgb');
      const latch = Math.sign(u[0] * r[0] + u[1] * r[1]) || 1;
      const side = [latch, -latch].find((k) => ![TILE.WALL, TILE.PILLAR].includes(getTile(level, s.x + r[0] * k - out[0], s.z + r[1] * k - out[1])));
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3).rotateY(Math.PI).translate((side ?? 0) * (0.5 + STEEL_DOOR.SIGN), 1.58, -0.006), signMat);
      sign.visible = side !== undefined;
      sign.applyMatrix4(basis);
      this.group.add(mesh, pivot, frame, sign);
      this.items.push({ s, face, out, pivot, closed, open, meshes: [mesh, frame, sign], materials: [well, doorMat, signMat], map, light });
    }
    this.setPower(1);
  }

  setPower(power) {
    for (const { materials: [well, door, sign], light } of this.items) {
      well.color.setScalar(power);
      door.color.setRGB(...light).multiplyScalar(power);
      sign.color.setRGB(...light).multiplyScalar(power);
    }
  }

  /** Døren man står ved og ser mot, eller null. */
  near() {
    const w = this.ex.v.walk.walker;
    const look = [-Math.sin(w.yaw), -Math.cos(w.yaw)];
    return this.items.find(({ face, out }) => {
      const [dx, dz] = [face[0] - w.x, face[1] - w.z];
      const d = Math.hypot(dx, dz);
      return d < GO.REACH && (dx * out[0] + dz * out[1]) > 0 && (look[0] * dx + look[1] * dz) / (d || 1) > 0.3;
    }) ?? null;
  }

  prompt() {
    if (this.going || !this.near()) return null;
    return this.ex.hunt.lockText() ?? 'E – go down the stairs';
  }

  /** E: ned trappen (true), eller false når man ikke står ved en av dørene. */
  use() {
    if (this.going) return true;
    const item = this.near();
    if (!item) return false;
    if (this.ex.busy || !this.ex.hunt.tryExit()) return true; // låst: kassettjakten sier fra
    const w = this.ex.v.walk.walker;
    w.vx = w.vz = w.vy = 0;
    this.going = { item, t: 0, from: { x: w.x, z: w.z, y: w.floorY, yaw: w.yaw, pitch: w.pitch }, handed: false, stepIn: GO.OPEN };
    const v = this.ex.v;
    if (v.walk.sound) v.audio.door(true);
    return true;
  }

  /** Ett bilde av nedgangen (walkmode.update): døren går opp, man går gjennom og ned, og så neste nivå (explorer.goDeeper). */
  update(dt, input, camera) {
    const g = this.going;
    const v = this.ex.v;
    const w = v.walk.walker;
    input.consumeLook(); // blikket følger trappen
    if (!g.handed && this.ex.busy) return void this.stop(); // noe annet tok over (skikkelsen)
    g.t += dt;
    const { item, from } = g;
    const { face, out } = item;
    const open = smooth(Math.min(1, g.t / GO.OPEN));
    item.pivot.rotation.y = item.closed + Math.atan2(Math.sin(item.open - item.closed), Math.cos(item.open - item.closed)) * open;
    // Først fram til døren, så inn og ned: f er avstanden innover fra døråpningen.
    const f = g.t < GO.OPEN ? -0.6 : -0.6 + (g.t - GO.OPEN) * GO.SPEED;
    const target = [face[0] + out[0] * f, face[1] + out[1] * f];
    const k = g.t < GO.OPEN ? open : 1;
    w.x = from.x + (target[0] - from.x) * k;
    w.z = from.z + (target[1] - from.z) * k;
    const { RISE, TREAD, STEPS } = STAIRWELL;
    w.floorY = f <= 1 ? from.y * (1 - k) : -Math.min(STEPS * RISE, ((f - 1) / TREAD) * RISE);
    w.yaw = lerpAngle(from.yaw, Math.atan2(-out[0], -out[1]), Math.min(1, g.t / GO.OPEN));
    w.pitch = from.pitch + (-0.28 - from.pitch) * Math.min(1, g.t / (GO.OPEN + 0.6));
    if (g.t > GO.OPEN && (g.stepIn -= dt) <= 0 && v.walk.sound) {
      g.stepIn = GO.STEP;
      v.audio.step(f > 1 ? 'concrete' : 'tile', 0.8);
    }
    if (!g.handed && g.t >= GO.LEAVE) {
      g.handed = true;
      this.ex.goDeeper({ door: { info: { x: item.s.x, z: item.s.z }, stairs: true }, wait: GO.WAIT });
    }
    w.applyToCamera(camera);
  }

  stop() {
    this.going = null;
  }

  clear() {
    this.stop();
    for (const { meshes, pivot, materials, map } of this.items) {
      this.group.remove(...meshes, pivot);
      for (const m of [...meshes, ...pivot.children]) m.geometry.dispose();
      for (const m of materials) m.dispose();
      map.dispose();
    }
    this.items = [];
  }
}
