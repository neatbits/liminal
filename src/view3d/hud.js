// HUD over 3D-vinduet: gålinje, hint, VHS-tekst, lastemelding, korte beskjeder og plask.
import { getMood } from '../gen/moods.js';
import { walkbarHtml } from './hud-walkbar.js';
import { t, getLanguage } from '../core/i18n.js';
import { getTapeState } from '../audio/cassette-player.js';
import { introCueAt } from '../gen/intro-subtitles.js';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function el(tag, cls, html = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = html;
  return e;
}

export class Hud {
  /** @param actions { exit(), resume(), vhs(), sound(), music(), photo(), mood(), setMood(id), drift() } */
  constructor(root, actions) {
    this.root = el('div', 'hud');
    this.walkbar = el('div', 'hud-walkbar', walkbarHtml()); // pausepanelet (view3d/hud-walkbar.js)
    this.hint = el('div', 'hud-hint');
    this.vhs = el('div', 'hud-vhs', '<span class="vhs-play">PLAY ▶</span><span class="vhs-speed">SP</span><span class="vhs-time"></span>');
    this.loading = el('div', 'hud-loading', t('Building the room …'));
    this.message = el('div', 'hud-message');
    for (const n of [this.walkbar, this.hint, this.vhs, this.loading, this.message]) {
      n.hidden = true;
      this.root.append(n);
    }
    this.prompt = el('div', 'hud-prompt');
    this.prompt.hidden = true;
    this.subtitle = el('div', 'hud-subtitle');
    this.subtitle.hidden = true;
    this.root.append(this.prompt, this.subtitle);
    this.chalkDot = el('div', 'hud-chalk'); // midt i blikket mens man tegner med kritt (R, view3d/chalk-marks.js)
    this.chalkDot.hidden = true;
    this.root.append(this.chalkDot);
    this.crosshair = el('div', 'hud-crosshair'); // diskret sikteprikk (settings.crosshair: 'auto' | 'on' | 'off')
    this.crosshair.hidden = true;
    this.root.append(this.crosshair);
    this._crosshairMode = 'auto';
    this._walking = false;
    this._chalkOn = false;
    this.splash = el('div', 'hud-splash');
    this.root.prepend(this.splash);
    this.shot = el('div', 'hud-shot');
    this.root.prepend(this.shot);
    // Overgang til et nytt nivå: svart, og så en tittel («LEVEL 3», temaets navn).
    this.black = el('div', 'hud-black');
    this.titleCard = el('div', 'hud-title', '<b></b><span></span>');
    this.glitchEl = el('div', 'hud-glitch');
    this.loadScreen = el('div', 'hud-loadscreen', '<div class="hud-load-box"><div class="hud-load-kicker">NOCLIP</div><div class="hud-load-title"></div><div class="hud-load-bar"><div class="hud-load-fill"></div></div><div class="hud-load-sub"></div></div>');
    this.loadScreen.hidden = true;
    this.root.append(this.black, this.titleCard, this.glitchEl, this.loadScreen);
    this.walkbar.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      const { act, pick } = button?.dataset ?? {};
      if (pick) actions.setMood?.(pick); // stemningsvelgeren på pause
      else if (act && actions[act]) actions[act]();
    });
    root.append(this.root);
    this._clock = 0;
    this._ambientSub = null;
    this._ambientSubLeft = 0;
    this._touch = !globalThis.window?.liminalDesktop && matchMedia('(pointer: coarse)').matches;
    this.root.classList.toggle('touch', this._touch); // pausepanelet viser museteksten bare uten berøring
  }

  _syncCrosshair() {
    const aim = Boolean(this._promptText);
    const paused = this.root.classList.contains('paused');
    const show = this._walking && !paused && !this._chalkOn && (this._crosshairMode === 'on' || (this._crosshairMode === 'auto' && aim));
    this.crosshair.hidden = !show;
    this.crosshair.classList.toggle('aim', aim);
  }

  /** Sikteprikken midt på skjermen: 'auto' (bare når noe kan brukes), 'on' (alltid) eller 'off'. */
  setCrosshair(mode = 'auto') {
    this._crosshairMode = mode;
    this._syncCrosshair();
  }

  setWalking(on) {
    this._walking = Boolean(on);
    this.walkbar.hidden = !on || (!this._touch && !this.root.classList.contains('paused'));
    if (!on) this.hint.hidden = true;
    if (!on) this.root.classList.remove('paused');
    this._syncCrosshair();
  }

  /** Skjuler/viser all HUD (H) for ren «found footage»-visning uten tekst, kart og sikteprikk. */
  toggleClean() {
    const on = this.root.classList.toggle('hud-clean');
    if (!on) this.flash('HUD shown (H to hide)', 1800);
  }

  /** Prikken krittet tegner etter, mens R holdes. */
  setChalk(on) {
    this._chalkOn = Boolean(on);
    this.chalkDot.hidden = !on;
    this._syncCrosshair();
  }

  /** Oppdaterer pausepanelet ved live språkbytte i Settings (core/i18n.js). */
  refreshLanguage(settings) {
    this.walkbar.innerHTML = walkbarHtml();
    if (this._extra) this.walkbar.querySelector('.hud-extra').textContent = this._extra;
    if (settings) this.setToggles(settings);
  }

  /** «Walking» eller «Sliding» i gålinjen. */
  setRiding(on) {
    this.walkbar.querySelector('.hud-badge').textContent = t(on ? 'Sliding' : 'Walking');
  }

  /** Kort tekst midt nede, f.eks. «E – open the door»; null skjuler den. */
  setPrompt(text) {
    if (this._promptText === text) return;
    this._promptText = text;
    this.prompt.hidden = !text;
    this.prompt.textContent = text ?? '';
    this._syncCrosshair();
  }

  /** Et svakt blågrønt slør over bildet når man plasker ned i vannet: tydeligere jo fortere (m/s), men aldri sterkt. */
  splashFlash(speed = 4) {
    this.splash.style.setProperty('--splash', (0.12 + 0.22 * Math.min(1, Math.max(0, speed) / 8)).toFixed(2));
    this.splash.classList.remove('go');
    void this.splash.offsetWidth; // start animasjonen på nytt
    this.splash.classList.add('go');
  }

  /** Drømmegange: gålinjen tones ned, og «Walking» blir «Drifting». */
  setDrifting(on) {
    this.root.classList.toggle('drifting', on);
    this.walkbar.querySelector('[data-act="drift"]').classList.toggle('on', on);
    this.walkbar.querySelector('.hud-badge').textContent = t(on ? 'Drifting' : 'Walking');
    if (on) this.hint.hidden = true;
  }

  /** Nivå og kassetter i gålinjen, f.eks. «LEVEL 2 · 📼 1/4» (tom tekst skjuler den). */
  setExtra(text) {
    if (this._extra === text) return;
    this._extra = text;
    this.walkbar.querySelector('.hud-extra').textContent = text;
  }

  /** Bildet rives opp i videostøy (når monsteret tar deg). */
  glitch() {
    this.glitchEl.classList.remove('go');
    void this.glitchEl.offsetWidth;
    this.glitchEl.classList.add('go');
  }

  /** Svart over bildet; instant: uten overgang (f.eks. før Game mode viser Level 1). */
  fade(on, instant = false) {
    if (instant) this.black.style.transition = 'none';
    this.black.classList.toggle('on', on);
    if (instant) {
      void this.black.offsetWidth;
      this.black.style.transition = '';
    }
  }

  title(main, sub) {
    const head = this.titleCard.querySelector('b');
    head.textContent = main;
    head.hidden = !main;
    this.titleCard.querySelector('span').textContent = sub;
    this.titleCard.classList.remove('go');
    void this.titleCard.offsetWidth;
    this.titleCard.classList.add('go');
  }

  /** Hvitt blink når man tar et bilde. */
  photoFlash() {
    this.shot.classList.remove('go');
    void this.shot.offsetWidth;
    this.shot.classList.add('go');
  }

  /** PC: kontrollene vises bare på pause. Berøring: behold den trykkbare gålinjen. */
  setLocked(locked, walking, paused = walking && !locked && !this._touch) {
    paused = walking && paused;
    this.root.classList.toggle('paused', paused);
    this.walkbar.hidden = !walking || (!this._touch && !paused);
    // På pause står hjelpen i panelet (.hud-help); berøring har sin egen tekst nederst.
    this.hint.hidden = !walking || (locked && !paused) || (paused && !this._touch);
    this.hint.textContent = paused
      ? t('Paused · Tap Resume to keep walking')
      : this.phoneControls ? 'Left thumb: move · Right thumb: look around'
        : this._touch ? 'Left side: walk · Right side: look around' : t('Drag to look around · WASD to walk · Esc to exit');
    this._syncCrosshair();
  }

  setStats(meters, explored) {
    this.walkbar.querySelector('.hud-stats').textContent = `${Math.round(meters)} m walked · ${Math.round(explored * 100)} % explored`;
  }

  setToggles({ vhs, sound, music, mood }) {
    const m = this.walkbar.querySelector('[data-act="mood"]');
    m.textContent = `${t('Mood')}: ${t(getMood(mood).label)}`;
    m.dataset.mood = mood;
    for (const b of this.walkbar.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === mood));
    this.walkbar.querySelector('.hud-mood-hint').textContent = t(getMood(mood).hint ?? ''); // hva stemningen gjør (på pause)
    // Av/på vises både med farge og ikon, og leses opp (aria-pressed).
    const toggle = (act, on, icons) => {
      const b = this.walkbar.querySelector(`[data-act="${act}"]`);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      if (icons) b.dataset.icon = icons[on ? 0 : 1];
    };
    toggle('vhs', !!vhs);
    toggle('sound', !!sound, ['🔊', '🔇']);
    toggle('music', !!music, ['♪', '🔕']);
  }

  setVhs(on) {
    this.vhs.hidden = !on;
  }

  /** «Building the room …» øverst; text: en annen tekst, midt på skjermen (over svart, view3d/noclip.js venter på butikken). */
  setLoading(on, text = null) {
    this.loading.hidden = !on;
    this.loading.textContent = text ? t(text) : t('Building the room …');
    this.loading.classList.toggle('center', !!text);
  }

  /** Fullskjerms lasteskjerm (Noclip start og Continue): over svart, med tittel, fremdriftslinje og status. */
  setLoadScreen(on, { title = '', sub = '', progress = 0, kicker = 'NOCLIP' } = {}) {
    clearTimeout(this._loadHide);
    if (!on) {
      if (this.loadScreen.hidden) return;
      this.loadScreen.classList.remove('on');
      this._loadHide = setTimeout(() => { this.loadScreen.hidden = true; }, 420);
      return;
    }
    this.loadScreen.querySelector('.hud-load-kicker').textContent = kicker;
    this.loadScreen.querySelector('.hud-load-title').textContent = title ? t(title) : '';
    this.loadScreen.querySelector('.hud-load-sub').textContent = sub ? t(sub) : '';
    this.loadScreen.querySelector('.hud-load-fill').style.width = `${Math.max(4, Math.min(100, progress))}%`;
    this.loadScreen.hidden = false;
    void this.loadScreen.offsetWidth;
    this.loadScreen.classList.add('on');
  }

  /** En melding midt på skjermen i ms. big: stor og lett å lese (hintene første gang, view3d/noclip-intro.js). */
  flash(text, ms = 2200, { big = false } = {}) {
    this.message.textContent = text;
    this.message.classList.toggle('big', big);
    this.message.hidden = false;
    clearTimeout(this._msgTimer);
    this._msgTimer = setTimeout(() => (this.message.hidden = true), ms);
  }

  /** Viser undertekst nederst på skjermen i `ms` millisekunder (f.eks. PA-høyttalere i Noclip). */
  showSubtitle(text, ms = 5500) {
    this._ambientSub = text || null;
    this._ambientSubLeft = text ? Math.max(1, ms / 1000) : 0;
  }

  /** Tømmer aktiv PA-/omgivelses-undertekst (f.eks. ved nivåskifte). */
  clearSubtitle() {
    this._ambientSub = null;
    this._ambientSubLeft = 0;
  }

  /** Oppdaterer VHS-klokken og synkroniserte undertekster (intro-kassetten og PA-høyttalere). */
  tick(dt) {
    if (this._ambientSubLeft > 0) {
      this._ambientSubLeft -= dt;
      if (this._ambientSubLeft <= 0) this.clearSubtitle();
    }
    const st = getTapeState();
    const introLine = st.playing && st.tape?.clip === 'intro_tape' ? introCueAt(st.elapsed, getLanguage()) : null;
    const line = introLine ?? this._ambientSub;
    if (line !== this._subText) {
      this._subText = line;
      this.subtitle.hidden = !line;
      this.subtitle.textContent = line ?? '';
    }
    this._clock -= dt;
    if (this.vhs.hidden || this._clock > 0) return;
    this._clock = 0.5;
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    this.vhs.querySelector('.vhs-time').textContent = `${MONTHS[d.getMonth()]}. ${pad(d.getDate())} 1997  ${time}`;
  }
}
