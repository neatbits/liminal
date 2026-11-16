// TV-en på pulten i Night Shift (view3d/shift-run.js): den viser kameraet man har valgt (kamerabildet tegnes i et lite mål, med
// fløyens tåke og eksponering, og settes på skjermen i stedet for sne-støyen: world.objects.setFeed). Space zoomer inn fra stolen til
// TV-en fyller bildet med rammen rundt – man går ikke «inn i» kameraet – og ut igjen. Gir også hvor glasset er på skjermen, så navnet
// og tiden kan stå på det (view3d/shift-screen.js).
import * as THREE from 'three';
import { getTheme } from '../core/themes.js';

/** Bildet: mål og ganger i sekundet (oppe: tett på), zoomen (s) og hvor glasset sitter på fronten av TV-en (andeler av bredden og høyden). */
export const SHIFT_TV = { size: [640, 480], fps: 8, near: 15, zoom: 0.35, margin: 1.12, glass: { x: [0.155, 0.845], y: [0.365, 0.88] } }; // glass: målt på et skjermbilde (bildet, ikke rammen)
/** Kamerabildet: tåken og eksponeringen ganget med fløyens (et overvåkningskamera er mørkere og ser lenger). */
export const SHIFT_VIEW = { fog: 0.45, exposure: 0.8 };

const ease = (k) => k * k * (3 - 2 * k);
const corner = new THREE.Vector3();

export class ShiftMonitor {
  /** @param run view3d/shift-run.js (ShiftRun) */
  constructor(run) {
    this.r = run;
    this.rt = new THREE.WebGLRenderTarget(...SHIFT_TV.size);
    this.cctv = new THREE.PerspectiveCamera(62, SHIFT_TV.size[0] / SHIFT_TV.size[1], 0.05, 400);
    this.reset();
  }

  get v() {
    return this.r.ex.v;
  }

  reset() {
    this.t = 0;
    this.k = 0; // 0 = i stolen, 1 = helt inne ved TV-en
    this.box = null;
  }

  /** TV-en i vaktrommet: boksen rundt den i verden (når modellen er lastet). */
  _box() {
    if (this.box) return this.box;
    const item = this.v.world?.objects?.items.find((it) => it?.userData.object?.id === 'tv');
    if (!item) return null;
    item.updateMatrixWorld(true);
    this.box = new THREE.Box3().setFromObject(item);
    return this.box;
  }

  /** Er TV-en i synsfeltet (frustum fra stolen)? */
  seen(frustum) {
    const box = this._box();
    return !!box && frustum.intersectsBox(box);
  }

  /**
   * Hver ramme: zoomen (on = skjermen oppe) og kamerabildet – som ikke tegnes mens man ser en annen vei (visible: TV-en er i
   * synsfeltet). Returnerer glasset på skjermen ({ x, y, w, h } i px) når man er inne.
   */
  update(dt, on, visible = true) {
    this.k = Math.max(0, Math.min(1, this.k + (on ? dt : -dt) / SHIFT_TV.zoom));
    if (!on && this.k === 0 && !visible) this.t = 0; // nytt bilde med en gang den er i synsfeltet igjen
    else if ((this.t -= dt) <= 0) {
      this.t = 1 / (this.k > 0.5 ? SHIFT_TV.near : SHIFT_TV.fps);
      this._feed();
    }
    if (this.k > 0) this._zoom(ease(this.k));
    return this.k > 0.95 ? this._glass() : null;
  }

  /** Kameraet fra øyet mot et sted rett foran TV-en, der hele fronten med rammen fyller bildet. */
  _zoom(k) {
    const box = this._box();
    if (!box) return;
    const cam = this.v.camera;
    const c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const dist = Math.max((size.y / 2) / tan, (size.x / 2) / (tan * cam.aspect)) * SHIFT_TV.margin;
    const to = new THREE.Vector3(c.x, c.y, box.max.z + dist); // TV-en vender mot +z (mot stolen)
    const look = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, new THREE.Vector3(c.x, c.y, box.max.z), cam.up));
    cam.position.lerp(to, k);
    cam.quaternion.slerp(look, k);
    cam.updateMatrixWorld();
  }

  /** Glasset på skjermen: hjørnene av glasset (på fronten av TV-en) projisert til piksler. */
  _glass() {
    const box = this._box();
    if (!box) return null;
    const { x, y } = SHIFT_TV.glass;
    const el = this.v.renderer.domElement;
    const [W, H] = [el.clientWidth, el.clientHeight];
    const px = (fx, fy) => {
      corner.set(box.min.x + (box.max.x - box.min.x) * fx, box.min.y + (box.max.y - box.min.y) * fy, box.max.z).project(this.v.camera);
      return [((corner.x + 1) / 2) * W, ((1 - corner.y) / 2) * H];
    };
    const [x0, y1] = px(x[0], y[0]);
    const [x1, y0] = px(x[1], y[1]);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /** Kamerabildet på TV-en: tegnet med fløyens tåke og eksponering, så navets igjen. */
  _feed() {
    const v = this.v, world = v.world;
    if (!world?.objects?.setFeed) return;
    const fog = { color: v.scene.fog.color.clone(), density: v.scene.fog.density };
    const exposure = v.renderer.toneMappingExposure;
    world.objects.setFeed(null); // TV-en kan ikke vise bildet den selv tegnes inn i
    this.pose(this.cctv);
    v.renderer.setRenderTarget(this.rt);
    v.body.showFor(() => v.renderer.render(v.scene, this.cctv)); // kameraene ser deg i stolen
    v.renderer.setRenderTarget(null);
    v.scene.fog.color.copy(fog.color);
    v.scene.fog.density = fog.density;
    v.renderer.toneMappingExposure = exposure;
    world.objects.setFeed(this.rt.texture);
  }

  /** Kameraet man har valgt: stillingen, og fløyens tåke og eksponering. */
  pose(camera) {
    const v = this.v, { run, facility } = this.r;
    const n = facility.nodes.get(run.cams[run.cam]);
    const [ox, oz] = n.zone < 0 ? [0, 0] : facility.wings[n.zone].offset;
    camera.position.set(ox + n.cam.pos[0], n.cam.pos[1], oz + n.cam.pos[2]);
    camera.lookAt(ox + n.cam.look[0], n.cam.look[1], oz + n.cam.look[2]);
    camera.updateMatrixWorld();
    const theme = getTheme(n.zone < 0 ? facility.hub.theme : facility.wings[n.zone].theme);
    v.scene.fog.color.set(theme.fog.color);
    v.scene.fog.density = theme.fog.density * SHIFT_VIEW.fog; // tynnere enn når man går der: kameraet ser langt
    v.renderer.toneMappingExposure = theme.exposure * SHIFT_VIEW.exposure;
  }

  dispose() {
    this.v.world?.objects?.setFeed?.(null);
    this.rt.dispose();
  }
}
