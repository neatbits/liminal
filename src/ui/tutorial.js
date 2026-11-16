// Opplæringen i editoren («Your first room», stegene i core/tutorial.js): et kort nede til høyre som sier hva
// man skal gjøre, med knappen eller stedet det gjelder markert (.tutorial-target). Appen sier fra ved hver endring (poke);
// steget går videre når sjekken sier at det er gjort. Første gang man går til Create, tilbys den (offer). Stilen: styles/tutorial.css.
import { createLevel } from '../core/level.js';
import { saveSettings } from '../core/storage.js';
import { STEPS, NEXT_TOOLS, TUTORIAL_ROOM, tutorialStats } from '../core/tutorial.js';
import { h } from './dom.js';

const PAUSE = 900; // ms med haken før neste steg

/** Det som markeres i hvert steg; verktøyknappene ligger i Tools-fanen. */
const TARGETS = {
  floor: (app) => toolButton(app, 'floor'),
  rect: (app) => app.sidebar.tools.shapeButtons.get('rect'),
  door: (app) => toolButton(app, 'doors'),
  water: (app) => toolButton(app, 'water'),
  lights: (app) => toolButton(app, 'lights'),
  look: (app) => document.querySelector(app.layout.layout === '2d' ? '#layout-toggle' : '#viewport3d'),
  walk: () => document.querySelector('#btn-walk-top'),
  save: () => document.querySelector('#menus .menu > button'),
};

function toolButton(app, id) {
  if (app.sidebar.tab !== 'tools') app.sidebar.showTab('tools');
  return app.sidebar.tools.toolButtons.get(id);
}

export class Tutorial {
  /** @param app App (app/app.js); replace(level): bytter rom etter å ha spurt om ulagret arbeid (app/actions.js) */
  constructor(app, replace) {
    this.app = app;
    this.replace = replace;
    this.step = -1;
    this.card = h('aside', { class: 'tutorial', 'aria-live': 'polite', hidden: true });
    document.body.append(this.card);
    const view = document.querySelector('#viewport3d');
    const look = () => this.step >= 0 && STEPS[this.step].id === 'look' && ((this.seen.looked = true), this.poke());
    view?.addEventListener('pointerdown', look);
    view?.addEventListener('wheel', look, { passive: true });
  }

  get active() {
    return this.step >= 0;
  }

  /** Første gang man går til Create: et lite tilbud (huskes når man svarer). */
  offer() {
    if (this.active || this.app.settings.tutorial) return;
    this._card(
      h('p', { class: 'tutorial-kicker', text: 'New here?' }),
      h('h2', { text: 'Build your first room' }),
      h('p', { text: 'Eight short steps – floor, a door, water, lights – and then you walk through it. About three minutes.' }),
      this._actions(['No thanks', () => ((this.card.hidden = true), this._remember('seen'))], ['Start', () => this.start(), true]),
    );
  }

  async start() {
    const level = createLevel(TUTORIAL_ROOM);
    this.stop();
    this.room = level;
    if (!(await this.replace(level))) return;
    this._remember('seen');
    this.app.setTool('floor');
    this.app.setShape('brush');
    this._begin(0);
  }

  /** Avslutter (End tutorial, eller man åpnet et annet rom): kortet og markeringen bort. */
  stop() {
    this.step = -1;
    clearTimeout(this.timer);
    this._mark(null);
    this.card.hidden = true;
  }

  /** Appen: noe har endret seg (rommet, verktøyet, visningen, gåmodus, lagring). */
  poke() {
    if (!this.active || this.timer) return;
    const { app } = this;
    if (app.viewer.mode === 'walk') {
      this.seen.walking = true;
      this.card.hidden = true;
      return;
    }
    this.card.hidden = false;
    const step = STEPS[this.step];
    if (app.level !== this.room) {
      // Save as copy gir et nytt rom (lagret); alt annet er et annet rom, og da er opplæringen over.
      if (step.id !== 'save' || app.level.id == null) return this.stop();
      this.room = app.level;
    }
    Object.assign(this.seen, {
      shape: app.editor.shape,
      walked: this.seen.walked || (this.seen.walking && app.viewer.mode !== 'walk'),
      saved: app.level.id != null && !app.dirty,
    });
    this._mark(TARGETS[step.id](app));
    if (step.done(tutorialStats(app.editor.level), this.base, this.seen)) this._next();
  }

  _begin(i) {
    this.step = i;
    this.timer = null;
    this.base = tutorialStats(this.app.editor.level);
    this.seen = { shape: this.app.editor.shape, looked: false, walking: false, walked: false, saved: false };
    const s = STEPS[i];
    // 3D-oversikten ble rammet inn rundt det første gulvet: nå viser den alt som er bygget.
    if (s.id === 'look' && this.app.viewer.mode !== 'walk') this.app.viewer.view('reset');
    this._card(
      h('p', { class: 'tutorial-kicker', text: `Step ${i + 1} of ${STEPS.length}` }),
      h('h2', { text: s.title }),
      h('p', { text: s.text }),
      h('ol', { class: 'tutorial-dots', 'aria-hidden': 'true' }, STEPS.map((_, k) => h('li', { class: k < i ? 'done' : k === i ? 'now' : '' }))),
      this._actions(['End tutorial', () => this.stop()], ['Skip step', () => this._advance()]),
    );
    this.poke();
  }

  /** Steget er gjort: en hake en liten stund, så neste. */
  _next() {
    this.card.classList.add('tutorial-done');
    this._mark(null);
    this.timer = setTimeout(() => this._advance(), PAUSE);
  }

  _advance() {
    clearTimeout(this.timer);
    this.card.classList.remove('tutorial-done');
    if (this.step + 1 < STEPS.length) return this._begin(this.step + 1);
    this._finish();
  }

  _finish() {
    this.step = -1;
    this.timer = null;
    this._remember('done');
    const pick = (tool) => () => (this.app.sidebar.showTab('tools'), this.app.setTool(tool));
    this._card(
      h('p', { class: 'tutorial-kicker', text: 'Done' }),
      h('h2', { text: 'Your first room' }),
      h('p', { text: 'That’s the heart of it. Each tool explains itself under the buttons on the left – some to try next:' }),
      h('div', { class: 'tutorial-next' }, NEXT_TOOLS.map(([label, tool]) => h('button', { type: 'button', class: 'chip', text: label, onclick: pick(tool) }))),
      h('p', { class: 'tutorial-small', text: 'File → Examples shows finished rooms to take apart. Help → Editor tutorial runs this again.' }),
      this._actions(['Close', () => (this.card.hidden = true), true]),
    );
  }

  _card(...children) {
    this.card.replaceChildren(...children);
    this.card.hidden = false;
  }

  _actions(...buttons) {
    return h('div', { class: 'tutorial-actions' }, buttons.map(([text, onclick, primary]) =>
      h('button', { type: 'button', class: primary ? 'btn btn-accent' : 'btn', text, onclick })));
  }

  _mark(el) {
    if (this.marked === el) return;
    this.marked?.classList.remove('tutorial-target');
    this.marked = el;
    el?.classList.add('tutorial-target');
  }

  _remember(state) {
    if (this.app.settings.tutorial === 'done') return;
    this.app.settings.tutorial = state;
    saveSettings(this.app.settings);
  }
}
