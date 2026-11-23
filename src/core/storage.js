// Lokal lagring i nettleseren. Blokkert, full eller ødelagt lagring gir false/null;
// en ødelagt romliste skal aldri overskrives med en tom liste.
import { levelFromJSON, levelToJSON } from './serialize.js';
import { waveStrength } from './water.js';

const ROOMS_KEY = 'liminal.rooms.v1';
const DRAFT_KEY = 'liminal.draft.v1';
const SETTINGS_KEY = 'liminal.settings.v1';
const PROGRESS_KEY = 'liminal.progress.v1';
const DAILY_KEY = 'liminal.daily.v1';
const RUNS_KEY = 'liminal.runs.v1';
const CHALK_KEY = 'liminal.chalk.v1'; // krittsporet i Noclip (core/chalk-trail.js)

function store() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readJSON(key, fallback) {
  try {
    const raw = store()?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    const storage = store();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function readRooms() {
  const raw = store()?.getItem(ROOMS_KEY);
  const rooms = raw == null ? [] : JSON.parse(raw);
  if (!Array.isArray(rooms)) throw new Error('Invalid saved room list.');
  return rooms;
}

/** Liste over lagrede rom, nyeste først: [{ id, name, theme, w, h, updated }] */
export function listRooms() {
  try {
    return readRooms()
      .filter((r) => r && typeof r.id === 'string' && r.data && typeof r.data === 'object')
      .map(({ id, data, updated }) => ({ id, name: data.name, theme: data.theme, w: data.w, h: data.h, updated }))
      .sort((a, b) => b.updated - a.updated);
  } catch {
    return [];
  }
}

/** Lagrer rommet. Gir rommet en id første gang. Returnerer false ved feil. */
export function saveRoom(level) {
  try {
    const id = level.id || newId();
    const rooms = readRooms().filter((r) => r?.id !== id);
    rooms.push({ id, updated: Date.now(), data: levelToJSON(level) });
    if (!writeJSON(ROOMS_KEY, rooms)) return false;
    level.id = id;
    return true;
  } catch {
    return false;
  }
}

export function loadRoom(id) {
  try {
    const entry = readRooms().find((r) => r?.id === id);
    if (!entry) return null;
    const level = levelFromJSON(entry.data);
    level.id = id;
    return level;
  } catch {
    return null;
  }
}

export function deleteRoom(id) {
  try {
    return writeJSON(ROOMS_KEY, readRooms().filter((r) => r?.id !== id));
  } catch {
    return false;
  }
}

export function saveDraft(level) {
  try {
    return writeJSON(DRAFT_KEY, { id: level.id, data: levelToJSON(level) });
  } catch {
    return false;
  }
}

export function loadDraft() {
  const draft = readJSON(DRAFT_KEY, null);
  if (!draft?.data) return null;
  try {
    const level = levelFromJSON(draft.data);
    level.id = draft.id ?? null;
    return level;
  } catch {
    return null;
  }
}

export const DEFAULT_SETTINGS = Object.freeze({
  vhs: false,
  mood: 'liminal', // stemningen i gåmodus (gen/moods.js): normal … nightmare
  noclipMood: 'uncanny', // den verste stemningen i Noclip, valgt før turen (gen/noclip.js NOCLIP_MOOD_CHOICES)
  light: 'room', // lysfargen i visningen (core/tints.js): 'room' = rommets, ellers overstyrt
  levelSize: 'medium', // størrelsen på de uendelige nivåene (gen/sizes.js): small … huge
  grain: 'normal', // filmkornet i gåmodus: off, light, normal eller strong (core/graphics.js; eldre: true/false)
  sound: true,
  music: false, // musikken (audio/music.js)
  volume: 0.8,
  sensitivity: 1,
  headBob: 'full', // hodebevegelsen når man går (view3d/walker.js HEAD_BOB): full, reduced eller off
  fov: 75,
  waterReflections: true,
  waterDetail: false, // detaljert vann: speiling i full oppløsning og flere småbølger (tyngre)
  waterRealism: false, // realistisk vann (world/water/realism.js, core/water.js): krever waterDetail
  waterWaves: 1, // bakgrunnsbølger: 0 = stille, 1 = temaets styrke, 2 = dobbelt; plaskringer er uavhengige
  fullscreenAspect: 'screen', // format i fullskjerm (view3d/display.js): screen, 16:9, 21:9, 16:10
  renderScale: 1, // oppløsning: 1, 0.75 eller 0.5
  effects: 'full', // 'reduced' = uten bloom og kantutjevning
  fpsCap: 0, // bildefrekvens: 0 = ubegrenset, 60 eller 30
  // Grafikkvalgene (core/graphics.js): kantutjevning (auto følger effects), teksturskarphet (anisotropi) og av/på.
  antialiasing: 'auto', // 'auto', 'off', 'msaa' eller 'smaa'
  textureFilter: 8, // 4, 8 eller 16
  lighting: 'standard', // 'detailed' = lyskart for de store flatene (world/lightmapper.js)
  lightShafts: true, // solen gjennom vinduene som lys i lufta (world/shaft-mesh.js)
  surfaceDetail: true, // struktur i flatene (world/relief.js); av med effects: 'reduced'
  colorGrading: true, // tonen per tema og stemning (core/grades.js)
  wear: true, // slitasje og skitt etter stemningen (world/grime.js)
  grid: true,
  rulers: true,
  tutorial: null, // opplæringen i editoren (ui/tutorial.js): null = aldri tilbudt, 'seen' = tilbudt eller startet, 'done' = fullført
});

export function loadSettings() {
  const s = readJSON(SETTINGS_KEY, {});
  const out = { ...DEFAULT_SETTINGS, ...(s && typeof s === 'object' ? s : {}) };
  out.waterWaves = waveStrength(out.waterWaves);
  if (typeof out.grain === 'boolean') out.grain = out.grain ? 'normal' : 'off'; // fra før kornet hadde flere nivåer
  // Fra før stemningsskalaen: Scary mode → Nightmare, Scary · mild → Uncanny.
  if (s?.mood === undefined && s?.scary) out.mood = s.scaryMild ? 'uncanny' : 'nightmare';
  delete out.scary;
  delete out.scaryMild;
  return out;
}

const CHOSEN = Symbol('chosen mood'); // spillerens eget valg mens en spillmodus har sin egen stemning (lagres ikke selv)

/**
 * En spillmodus' stemning (view3d/mood.js quietMood): gjelder mens man spiller, men det er spillerens eget valg som lagres.
 * Settes valget tilbake, er det spillerens igjen. Før ble Noclip-stemningen (Uncanny fra nivå 21) lagret når man endret en
 * annen innstilling underveis.
 */
export function setQuietMood(settings, id) {
  if (!(CHOSEN in settings)) settings[CHOSEN] = settings.mood;
  settings.mood = id;
  if (id === settings[CHOSEN]) delete settings[CHOSEN];
}

/** Spilleren velger stemning selv (view3d/mood.js setMood): det valget lagres. */
export function setChosenMood(settings, id) {
  delete settings[CHOSEN];
  settings.mood = id;
}

export function saveSettings(settings) {
  return writeJSON(SETTINGS_KEY, CHOSEN in settings ? { ...settings, mood: settings[CHOSEN] } : settings);
}

/** Fremgangen i den uendelige utforskingen: dypeste nivå og kassetter funnet i alt. */
export function loadProgress() {
  const p = readJSON(PROGRESS_KEY, {});
  const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  return { deepest: count(p?.deepest), tapes: count(p?.tapes) };
}

/** Returnerer false når den ikke ble lagret (fremgangen er ikke kritisk; spillet går videre). */
export function saveProgress({ deepest, tapes }) {
  return writeJSON(PROGRESS_KEY, { deepest, tapes });
}

/** Daily level (gen/daily.js): beste tid og antall runder per dato, { '2026-10-29': { best, plays } }. */
export function loadDaily() {
  const d = readJSON(DAILY_KEY, {});
  const out = {};
  for (const [key, v] of Object.entries(d && typeof d === 'object' ? d : {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(v?.best) && v.best >= 0) out[key] = { best: v.best, plays: Math.max(1, Math.floor(v.plays) || 1) };
  }
  return out;
}

/** Returnerer false når de ikke ble lagret (ikke kritisk). */
export function saveDaily(records) {
  return writeJSON(DAILY_KEY, records);
}

/** Rekordene i Spot the wrong og The Descent: { spot, descent }. */
export function loadRuns() {
  const data = readJSON(RUNS_KEY, {});
  return data && typeof data === 'object' ? data : {};
}

/** Returnerer false når de ikke ble lagret (ikke kritisk). */
export function saveRuns(runs) {
  return writeJSON(RUNS_KEY, runs);
}

/** Krittsporet i Noclip (core/chalk-trail.js, view3d/noclip-chalk.js): rådata, readTrail sjekker det. */
export function loadChalk() {
  return readJSON(CHALK_KEY, null);
}

/** Returnerer false når det ikke ble lagret (ikke kritisk: tegningene er da bare borte neste tur). */
export function saveChalk(trail) {
  return writeJSON(CHALK_KEY, trail);
}
