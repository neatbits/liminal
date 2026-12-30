// Kikkert som standardutstyr i alle gåmoduser: høyreklikk tar den opp (raskt klikk slår den av/på, eller hold
// høyreklikk nede for å kikke og slipp for å ta den ned) og rullehjulet zoomer mellom 2× og 15×.
// Musefølsomheten dempes i takt med zoomen så man kan studere fjerne tårn og vinduer rolig.
import { binoClick } from '../audio/handling.js';

const MIN_ZOOM = 2.0;
const MAX_ZOOM = 15.0;
const START_ZOOM = 3.5;
const CLICK_MS = 240; // raskere enn dette = klikk-toggle; lengre = hold-og-slipp

const SVG = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="bino-lens" cx="50%" cy="50%" r="50%">
      <stop offset="84%" stop-color="black" stop-opacity="1"/>
      <stop offset="100%" stop-color="black" stop-opacity="0"/>
    </radialGradient>
    <mask id="bino-mask">
      <rect width="1600" height="900" fill="white"/>
      <circle cx="595" cy="450" r="372" fill="url(#bino-lens)"/>
      <circle cx="1005" cy="450" r="372" fill="url(#bino-lens)"/>
    </mask>
  </defs>
  <rect width="1600" height="900" fill="#050506" mask="url(#bino-mask)"/>
  <g stroke="rgba(235,232,220,0.22)" stroke-width="1.2" fill="none">
    <line x1="764" y1="450" x2="788" y2="450"/>
    <line x1="812" y1="450" x2="836" y2="450"/>
    <line x1="800" y1="422" x2="800" y2="438"/>
    <line x1="800" y1="462" x2="800" y2="478"/>
    <line x1="730" y1="446" x2="730" y2="454"/>
    <line x1="870" y1="446" x2="870" y2="454"/>
  </g>
</svg><span class="bino-zoom">3.5×</span>`;

export class Binoculars {
  constructor(viewer) {
    this.v = viewer;
    this.el = document.createElement('div');
    this.el.className = 'hud-bino';
    this.el.innerHTML = SVG;
    this.label = this.el.querySelector('.bino-zoom');
    viewer.hud.root.append(this.el);

    this.held = false;
    this.toggled = false;
    this._wasToggled = false;
    this._downAt = 0;
    this.blend = 0; // 0 = nede, 1 = oppe ved øynene
    this.zoom = START_ZOOM;
    this.targetZoom = START_ZOOM;
    this._lastFov = null;
    this._wasOpen = false;
    this._swayT = 0;

    this._bind();
  }

  /** Kan kikkerten brukes akkurat nå? (Tilgjengelig i alle gåmoduser, ikke over stort kart/fly/båt/sklie/pause.) */
  get allowed() {
    const v = this.v;
    if (v.mode !== 'walk' || v.walk.paused || v._photoOpen) return false;
    if (v.explorer?.noclip?.minimap?.big) return false;
    if (v.walk.rider.active || v.walk.plane?.active || v.walk.sea?.active) return false;
    return true;
  }

  get active() {
    return this.allowed && (this.held || this.toggled);
  }

  reset() {
    this.held = false;
    this.toggled = false;
    this.blend = 0;
    this.zoom = START_ZOOM;
    this.targetZoom = START_ZOOM;
    this.el.classList.remove('open');
    this.v.hud.root.classList.remove('bino-open');
    if (this._lastFov !== null && this.v.mode === 'walk') {
      this.v.camera.fov = this.v.settings.fov;
      this.v.camera.updateProjectionMatrix();
      this.v.walk.walker.sensitivity = this.v.settings.sensitivity;
      this._lastFov = null;
    }
    if (!this.v._photoOpen) this.v.postfx.setDof(0);
  }

  _bind() {
    const canvas = this.v.renderer.domElement;
    window.addEventListener('mousedown', (e) => {
      if (e.button !== 2 || !this.allowed) return;
      if (e.target !== canvas && document.pointerLockElement !== canvas) return;
      this._wasToggled = this.toggled;
      this._downAt = performance.now();
      this.held = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button !== 2 || !this.held) return;
      this.held = false;
      const heldMs = performance.now() - this._downAt;
      this.toggled = heldMs < CLICK_MS ? !this._wasToggled : false;
    });
    window.addEventListener('blur', () => {
      this.held = false;
      this.toggled = false;
    });
    window.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      this.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.targetZoom * factor));
      this.label.textContent = `${this.targetZoom.toFixed(1)}×`;
    }, { passive: false });
  }

  update(dt) {
    const on = this.active;
    if (!this.allowed && (this.toggled || this.held)) {
      this.toggled = false;
      this.held = false;
    }
    this.el.classList.toggle('open', on);
    this.v.hud.root.classList.toggle('bino-open', on);
    if (on !== this._wasOpen) {
      this._wasOpen = on;
      if (this.v.walk.sound) binoClick(this.v.audio, on);
    }

    const k = 1 - Math.exp(-14 * dt);
    this.blend += ((on ? 1 : 0) - this.blend) * k;
    this.zoom += (this.targetZoom - this.zoom) * (1 - Math.exp(-12 * dt));
    if (!on && this.blend < 0.004) {
      if (this._lastFov !== null) this.reset();
      return;
    }

    const baseFov = this.v.settings.fov;
    const effZoom = 1 + (this.zoom - 1) * this.blend;
    const fov = Math.max(3.4, baseFov / effZoom);
    if (this._lastFov === null || Math.abs(fov - this._lastFov) > 0.01) {
      this.v.camera.fov = fov;
      this.v.camera.updateProjectionMatrix();
      this._lastFov = fov;
    }
    // Dempet musefølsomhet i takt med forstørrelsen for stødig sikting, pluss subtil optisk dybdeskarphet og håndpust på høy zoom.
    this.v.walk.walker.sensitivity = this.v.settings.sensitivity * (fov / baseFov);
    this._swayT += dt;
    const sway = this.blend * Math.min(1.0, Math.max(0, (this.zoom - 2.2) / 11)) * 0.0022;
    if (sway > 0.0001) {
      this.v.camera.rotation.x += Math.sin(this._swayT * 1.45) * sway;
      this.v.camera.rotation.y += Math.cos(this._swayT * 0.95) * sway * 0.7;
    }
    if (!this.v._photoOpen) {
      const dofAmp = this.v.settings.effects === 'reduced' ? 0 : 0.0042 * this.blend * Math.min(1.6, this.zoom / 3.5);
      this.v.postfx.setDof(dofAmp, 0);
    }
  }
}
