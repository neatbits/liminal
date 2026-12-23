// Kroppen man går i (models/male_rigged: «Michael – LOD Man character» av Egunoff, CC BY 4.0, Mixamo-skjelett): den synes i speilene,
// gulvspeilingen og kamerabildene (Night Shift), ikke fra ens egne øyne. Modellen har ingen animasjoner, så leddene beveges her: et
// gangsteg etter farten (bein, knær, armer og albuer i motfase), rolig pust når man står, nede på huk når man kryper, og sittende i
// stolen i Night Shift. Lyset tas fra lysfeltet der man står (som de animerte gjenstandene, world/animated-objects.js). Bærer man
// campingsettet i Noclip (walker.pack, view3d/noclip-camp.js), henger sekken på ryggen.
import * as THREE from 'three';
import { MODEL_URLS, modelLoader } from '../world/objects.js';
import { withFlash } from '../world/flashlight.js';
import { PLAYER_MODEL } from '../core/player-credit.js';

export const BODY = {
  file: PLAYER_MODEL.file,
  height: 1.78, // m
  stride: 1.5, // m per hele gangsteg (to skritt)
  walk: 1.4, // m/s: farten der steget er fullt ut
  sit: 0.47, // m: hoftene ned når man sitter
  crouch: 0.42, // m: hoftene ned på huk
  near: 1, // m: lommelyktstrålen (fra øyet) lyser ikke opp kroppen nærmere enn dette
};

/** Sekken på ryggen (modellen til campkit, forsiden mot +z): høyde og hvor midten sitter i kroppens rom (m; kroppen ser mot +z). */
export const PACK = { file: 'backpack', height: 0.6, y: 1.17, z: -0.175 };

// Leddene (navnene i Mixamo-skjelettet) og aksene de bøyes om (lokale, i hvilestillingen). Fortegnene er funnet ved å se på dem.
const BONES = { hips: /Hips/, spine: /Spine_/, chest: /Spine2/, neck: /Neck/, lUp: /LeftUpLeg/, lLeg: /LeftLeg_/, rUp: /RightUpLeg/, rLeg: /RightLeg_/,
  lArm: /LeftArm_/, lFore: /LeftForeArm/, rArm: /RightArm_/, rFore: /RightForeArm/, rHand: /RightHand_/ };
export const AXES = {
  leg: new THREE.Vector3(1, 0, 0), // lår og knær: fram og tilbake
  armDown: new THREE.Vector3(1, 0, 0), // armene ned fra T-stillingen (samme fortegn på begge sider)
  armSwing: new THREE.Vector3(0, 0, 1), // armene fram og tilbake (når de henger ned)
  elbow: new THREE.Vector3(0, 0, 1),
};
// Beina (AXES.leg): + løfter låret fram, − bøyer kneet (leggen bakover). Før var det omvendt, og knærne bøyde seg feil vei.
export const POSE = { armDown: 1.38, legSwing: 0.5, knee: -0.85, armSwing: 0.45, armBias: 0.3, elbow: 0.35, sitLeg: 1.45, sitKnee: -1.5, crouchLeg: 1.1, crouchKnee: -1.9,
  flashArm: 1.5, flashPitch: 0.7, flashElbow: 0.2, grip: 1.1,
  helmArm: 1.45, helmElbow: 0.25 }; // lommelykten: høyrearmen fram (litt under vannrett), følger blikket opp og ned; rattet på havet (view3d/sea-boat.js): begge armene fram

const ELBOW = { l: 1, r: -1 }; // albuene er speilvendt: samme bøy fram trenger motsatt fortegn
const q = new THREE.Quaternion();
const mix = (a, b, f) => a + (b - a) * f;

const UP = new THREE.Vector3(0, 1, 0);
const aim = new THREE.Vector3();
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();

/**
 * Lommelykten i hånden (enkle former, m): skaftet med grepet i origo, hodet og linsen (som lyser) mot +y. Settes i hånden og rettes dit
 * man ser (update). Returnerer gruppen og metallet, som lyses som kroppen (grunnfargen i userData.base).
 */
function torch() {
  const group = new THREE.Group();
  const metal = new THREE.MeshBasicMaterial({ color: 0x2a2c30 });
  metal.userData.base = metal.color.clone();
  withFlash(metal, [1, 1, 1], BODY.near);
  const lens = new THREE.MeshBasicMaterial({ color: 0xfff4d8 });
  const part = (geo, mat, y) => Object.assign(group.add(new THREE.Mesh(geo, mat)).children.at(-1).position, { y });
  part(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 12), metal, 0);
  part(new THREE.CylinderGeometry(0.026, 0.018, 0.05, 14), metal, 0.105);
  part(new THREE.CylinderGeometry(0.023, 0.023, 0.004, 14), lens, 0.132);
  group.traverse((m) => { m.frustumCulled = false; });
  group.visible = false;
  return { group, metal };
}

export class PlayerBody {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'playerBody'; // speilene og kameraene viser den (world/mirrors.js, view3d/shift-monitor.js)
    this.group.visible = false;
    this.inner = new THREE.Group(); // modellen, sentrert under seg og skalert
    this.group.add(this.inner);
    this.bones = {};
    this.rest = {};
    this.materials = [];
    this.torch = torch();
    this.fingers = [];
    this.flash = 0; // armen med lommelykten (0–1, glidende)
    this.phase = 0;
    this.t = 0;
    this.lightT = 0;
    this.ready = null; // lastes første gang man går (load)
    this.whenLoaded = null; // kompileres da (view3d/compile.js)
  }

  /** Henter modellen (én gang): først når den trengs, så editoren ikke laster den. */
  load() {
    this.ready ??= modelLoader.loadAsync(MODEL_URLS[BODY.file]).then((gltf) => this._setup(gltf.scene)).then(() => this._loadPack()).then(() => this.whenLoaded?.()).catch((e) => console.warn(e));
    return this.ready;
  }

  _setup(scene) {
    scene.traverse((m) => {
      for (const [k, re] of Object.entries(BONES)) if (m.isBone && !this.bones[k] && re.test(m.name)) [this.bones[k], this.rest[k]] = [m, m.quaternion.clone()];
      if (m.isBone && /RightHand(Index|Middle|Ring|Pinky)[123]_/.test(m.name)) this.fingers.push({ bone: m, rest: m.quaternion.clone() }); // grepet om lykten
      if (m.isMesh) this._litMaterial(m);
    });
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const s = BODY.height / (box.max.y - box.min.y);
    const c = box.getCenter(new THREE.Vector3());
    this.inner.scale.setScalar(s);
    this.inner.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    this.inner.add(scene);
    // Lommelykten henger i høyre hånd; leddene er skalert (modellen og skjelettet), så den skaleres tilbake til meter.
    if (this.bones.rHand) {
      this.group.updateMatrixWorld(true);
      const s = this.bones.rHand.getWorldScale(new THREE.Vector3()).x;
      this.torch.group.scale.setScalar(1 / s);
      this.torch.group.position.set(0, 0.08 / s, 0); // i håndflaten, et stykke fra håndleddet
      this.bones.rHand.add(this.torch.group);
      this.materials.push(this.torch.metal);
    }
  }

  /** Gjør delen m lysbar som kroppen: fargen fra lysfeltet (update) og lommelykten. */
  _litMaterial(m) {
    const material = new THREE.MeshBasicMaterial({ map: m.material.map ?? null, color: 0xffffff });
    withFlash(material, [1, 1, 1], BODY.near);
    m.material = material;
    m.frustumCulled = false; // grensene gjelder grunnstillingen
    this.materials.push(material);
  }

  /** Sekken: plassert bak ryggen i grunnstillingen og festet til brystet, så den følger kroppen når den bøyer seg (og i speilet). */
  async _loadPack() {
    const chest = this.bones.chest;
    if (!chest) return;
    const { scene } = await modelLoader.loadAsync(MODEL_URLS[PACK.file]);
    scene.traverse((m) => m.isMesh && this._litMaterial(m));
    const box = new THREE.Box3().setFromObject(scene);
    const s = PACK.height / (box.max.y - box.min.y), c = box.getCenter(new THREE.Vector3());
    scene.scale.setScalar(s);
    scene.position.set(-c.x * s, -c.y * s, -c.z * s);
    const pack = new THREE.Group();
    pack.name = 'pack';
    pack.add(scene);
    pack.position.set(0, PACK.y, PACK.z);
    pack.rotation.y = Math.PI; // stroppene mot ryggen
    // I kroppens eget rom med brystet i hvilestillingen: attach beholder plasseringen når sekken flyttes over til leddet.
    const g = this.group, saved = [g.position.clone(), g.quaternion.clone(), g.scale.clone(), chest.quaternion.clone()];
    g.position.set(0, 0, 0);
    g.quaternion.identity();
    g.scale.setScalar(1);
    chest.quaternion.copy(this.rest.chest);
    g.add(pack);
    g.updateMatrixWorld(true);
    chest.attach(pack);
    [g.position, g.quaternion, g.scale].forEach((v, i) => v.copy(saved[i]));
    chest.quaternion.copy(saved[3]);
    pack.visible = this.wantPack ?? false;
    this.pack = pack;
  }

  /** Leddet k bøyd `angle` om aksen (i tillegg til hvilestillingen). */
  _bend(k, axis, angle) {
    const bone = this.bones[k];
    if (bone) bone.quaternion.copy(this.rest[k]).multiply(q.setFromAxisAngle(axis, angle));
  }

  /**
   * Stillingen: { speed (m/s), down (på huk), seated } og tiden. Gangsteget følger tilbakelagt vei, så føttene ikke sklir.
   * Returnerer hvor mye hoftene er senket (m).
   */
  pose(dt, { speed = 0, down = false, seated = false, piloting = false, flash = 0, pitch = 0, helm = false } = {}) {
    const hold = (swing, elbow) => this._rightArm(swing, elbow, flash, pitch);
    this.t += dt;
    this.phase += (speed * dt * Math.PI * 2) / BODY.stride;
    const k = Math.min(1, speed / BODY.walk);
    const p = this.phase;
    const breathe = Math.sin(this.t * 1.7) * 0.02 * (1 - k);
    this._bend('spine', AXES.leg, piloting ? -0.14 : 0);
    this._bend('chest', AXES.leg, breathe);
    this._bend('lArm', AXES.armDown, POSE.armDown);
    this._bend('rArm', AXES.armDown, POSE.armDown);
    if (piloting) {
      // Sitter i det åpne mikroflyet: lett bakoverlent i ryggstøet, føttene fram på fotstøtten og høyre hånd på stikka.
      for (const s of ['l', 'r']) {
        this._bend(`${s}Up`, AXES.leg, 1.42);
        this._bend(`${s}Leg`, AXES.leg, -1.02);
      }
      this.bones.lArm?.quaternion.multiply(q.setFromAxisAngle(AXES.armSwing, 0.52));
      this._bend('lFore', AXES.elbow, -0.82 * ELBOW.l);
      hold(-0.98, 0.45);
      return BODY.sit;
    }
    if (seated) {
      for (const s of ['l', 'r']) {
        this._bend(`${s}Up`, AXES.leg, POSE.sitLeg);
        this._bend(`${s}Leg`, AXES.leg, POSE.sitKnee);
      }
      this._bend('lFore', AXES.elbow, -0.9 * ELBOW.l); // hendene i fanget
      hold(0, 0.9);
      return BODY.sit;
    }
    if (helm) {
      for (const s of ['l', 'r']) {
        this._bend(`${s}Up`, AXES.leg, 0);
        this._bend(`${s}Leg`, AXES.leg, 0);
      }
      this.bones.lArm?.quaternion.multiply(q.setFromAxisAngle(AXES.armSwing, POSE.helmArm));
      this._bend('lFore', AXES.elbow, -POSE.helmElbow * ELBOW.l);
      hold(-POSE.helmArm, POSE.helmElbow);
      return 0;
    }
    const legs = down ? [POSE.crouchLeg, POSE.crouchLeg] : [Math.sin(p) * POSE.legSwing * k, -Math.sin(p) * POSE.legSwing * k];
    // Kneet bøyes mens beinet svinger fram (låret på vei fram: venstre når cos p > 0, høyre når cos p < 0).
    const knees = down ? [POSE.crouchKnee, POSE.crouchKnee] : [Math.max(0, Math.cos(p)) * POSE.knee * k, Math.max(0, -Math.cos(p)) * POSE.knee * k];
    this._bend('lUp', AXES.leg, legs[0]);
    this._bend('rUp', AXES.leg, legs[1]);
    this._bend('lLeg', AXES.leg, knees[0]);
    this._bend('rLeg', AXES.leg, knees[1]);
    // Armene i motfase med beina, albuene litt bøyd.
    // Forover er + for venstre og − for høyre (speilvendt); armene henger litt bak hoftene, så midten flyttes fram (armBias).
    this.bones.lArm?.quaternion.multiply(q.setFromAxisAngle(AXES.armSwing, (POSE.armBias - Math.sin(p) * POSE.armSwing) * k));
    this._bend('lFore', AXES.elbow, -POSE.elbow * (0.4 + 0.6 * k) * ELBOW.l);
    hold((-POSE.armBias - Math.sin(p) * POSE.armSwing) * k, POSE.elbow * (0.4 + 0.6 * k));
    return down ? BODY.crouch : 0;
  }

  /**
   * Høyrearmen (etter armDown): svingen og albuen fra gangen, eller – med lommelykten på (flash 0–1, glidende) – strakt fram dit man ser,
   * med lykten i hånden.
   */
  _rightArm(swing, elbow, flash, pitch) {
    const aim = -(POSE.flashArm + pitch * POSE.flashPitch); // forover er − for høyre
    this.bones.rArm?.quaternion.multiply(q.setFromAxisAngle(AXES.armSwing, mix(swing, aim, flash)));
    this._bend('rFore', AXES.elbow, -mix(elbow, POSE.flashElbow, flash) * ELBOW.r);
    this.torch.group.visible = flash > 0.05;
    for (const f of this.fingers) f.bone.quaternion.copy(f.rest).multiply(q.setFromAxisAngle(AXES.elbow, -POSE.grip * flash * ELBOW.r));
  }

  /** Hver ramme i gåmodus: der gåeren er, vendt samme vei, i stillingen etter farten, med lyset der. base: etasjen (walk.base). */
  update(dt, walker, base = 0, field = null, flash = 0) {
    this.load();
    const speed = Math.hypot(walker.vx ?? 0, walker.vz ?? 0);
    this.flash += (flash - this.flash) * Math.min(1, dt * 6); // armen løftes og senkes over et par tideler (lykten slår seg på med en gang)
    const drop = this.pose(dt, { speed: walker.seated ? 0 : speed, down: walker.down, seated: walker.seated, piloting: !!walker.piloting, flash: this.flash, pitch: walker.pitch ?? 0, helm: !!walker.atHelm });
    const size = walker.scale ?? 1; // liten i Noclip (gen/noclip-scale.js)
    this.group.scale.setScalar(walker.onGround ? 1e-4 : size); // sitter eller ligger på bakken i leiren (view3d/camp-rest.js): ingen kropp
    this.group.position.set(walker.x, walker.floorY + base - drop * size, walker.z);
    // Modellen ser mot +z, gåeren mot (−sin yaw, −cos yaw). I stolen vender kroppen mot pulten mens hodet snus (seatYaw); ved roret på
    // havet mot baugen mens kameraet går rundt (bodyYaw, view3d/sea-boat.js).
    // I mikroflyet (view3d/microlight.js) følger kroppen også flyets stigning og krengning (bodyTilt: [x, z]).
    const [tx, tz] = walker.bodyTilt ?? [0, 0];
    this.group.rotation.set(tx, (walker.bodyYaw ?? (walker.seated ? walker.seatYaw ?? walker.yaw : walker.yaw)) + Math.PI, tz, 'YXZ');
    if (field && (this.lightT -= dt) <= 0) {
      this.lightT = 0.25;
      const s = field.sample(walker.x, walker.floorY + 1.2, walker.z, 0, 1, 0);
      const glow = (s[3] + s[4] + s[5] + s[6]) * 0.25;
      const minSky = walker.piloting ? 0.72 : 0; // ute over byen i flyturen: dagslys som på selve flyet
      for (const m of this.materials) {
        m.color.setRGB(Math.min(1.5, Math.max(minSky, s[0] + glow)), Math.min(1.5, Math.max(minSky, s[1] + glow)), Math.min(1.5, Math.max(minSky, s[2] + glow)));
        if (m.userData.base) m.color.multiply(m.userData.base);
      }
    }
    if (this.torch.group.visible) this._aimTorch(walker);
    this.wantPack = !!walker.pack;
    if (this.pack) this.pack.visible = this.wantPack;
  }

  /** Lykten peker dit man ser (strålen kommer fra øyet, world/flashlight.js), uansett hvordan hånden står. */
  _aimTorch(walker) {
    const hand = this.bones.rHand;
    if (!hand) return;
    const [yaw, pitch] = [walker.yaw, walker.pitch ?? 0];
    aim.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    this.group.updateMatrixWorld(true);
    hand.getWorldQuaternion(qa).invert();
    this.torch.group.quaternion.copy(qa.multiply(qb.setFromUnitVectors(UP, aim)));
  }

  /** Synlig bare mens noe annet enn øynene ser: speilet, gulvet, et kamera. */
  showFor(fn) {
    const was = this.group.visible;
    this.group.visible = true;
    try { return fn(); } finally { this.group.visible = was; }
  }
}
