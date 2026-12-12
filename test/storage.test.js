import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLevel } from '../src/core/level.js';
import { saveRoom, loadRoom, listRooms, deleteRoom, saveDraft, loadDraft, saveSettings, loadSettings, setQuietMood, setChosenMood, loadDaily, saveDaily, loadNoclipPhotos, saveNoclipPhotos, migrateLegacyStorage } from '../src/core/storage.js';

const ROOMS = 'liminal.rooms.v1';
let data;
let storage;

beforeEach(() => {
  data = new Map();
  storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  vi.stubGlobal('localStorage', storage);
});
afterEach(() => vi.unstubAllGlobals());

describe('lokal lagring', () => {
  it('lagrer, oppdaterer, åpner og sletter rom uten å miste andre rom', () => {
    const a = createLevel({ name: 'A' });
    const b = createLevel({ name: 'B' });
    expect(saveRoom(a)).toBe(true);
    expect(saveRoom(b)).toBe(true);
    a.name = 'Renamed';
    expect(saveRoom(a)).toBe(true);
    expect(listRooms()).toHaveLength(2);
    expect(loadRoom(a.id).name).toBe('Renamed');
    expect(deleteRoom(a.id)).toBe(true);
    expect(loadRoom(a.id)).toBeNull();
    expect(loadRoom(b.id).name).toBe('B');
  });

  it('lagrede rom og utkast bevarer høye soner, LED-striper og lyspaneler', () => {
    const level = createLevel({ w: 8, h: 8 });
    level.ceilings[9] = 200;
    level.floors[10] = 100;
    level.decks[11] = 100;
    level.leds.set([1, 8], 0);
    level.panels.set([2, 3], 18);
    expect(saveRoom(level)).toBe(true);
    expect(saveDraft(level)).toBe(true);
    for (const back of [loadRoom(level.id), loadDraft()]) {
      expect(back.id).toBe(level.id);
      for (const key of ['ceilings', 'floors', 'decks', 'leds', 'panels']) expect(back[key]).toEqual(level[key]);
    }
  });

  it.each(['missing', 'blocked', 'full'])('rapporterer feil ved %s lagring og gir ikke rommet en id', (kind) => {
    if (kind === 'missing') vi.stubGlobal('localStorage', undefined);
    if (kind === 'blocked') Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
    if (kind === 'full') storage.setItem = () => { throw new Error('quota exceeded'); };
    const level = createLevel();
    expect(saveRoom(level)).toBe(false);
    expect(level.id).toBeNull();
    expect(saveDraft(level)).toBe(false);
    expect(saveSettings({ volume: 0.5 })).toBe(false);
    expect(deleteRoom('id')).toBe(false);
    expect(loadDraft()).toBeNull();
  });

  it.each(['{}', 'null', 'true', '"oops"', '{broken'])('bevarer en ødelagt romliste (%s) og gir ingen ufanget feil', (raw) => {
    data.set(ROOMS, raw);
    expect(listRooms()).toEqual([]);
    expect(loadRoom('id')).toBeNull();
    expect(saveRoom(createLevel())).toBe(false);
    expect(deleteRoom('id')).toBe(false);
    expect(data.get(ROOMS)).toBe(raw);
  });

  it('et ødelagt rom hindrer ikke åpning av et annet rom', () => {
    const level = createLevel();
    saveRoom(level);
    const rooms = JSON.parse(data.get(ROOMS));
    rooms.push({ id: 'broken', data: { format: 'liminal-room' } }, null);
    data.set(ROOMS, JSON.stringify(rooms));
    expect(loadRoom('broken')).toBeNull();
    expect(loadRoom(level.id).id).toBe(level.id);
  });

  it('bruker standardinnstillinger når lagrede innstillinger er ødelagt', () => {
    data.set('liminal.settings.v1', '{broken');
    expect(loadSettings().volume).toBe(0.8);
  });

  it('eldre innstillinger beholder vanlige bølger, og valget om stille vann lagres', () => {
    saveSettings({ volume: 0.5 });
    expect(loadSettings().waterWaves).toBe(1);
    for (const waterWaves of [0, 1.5, 2]) {
      expect(saveSettings({ waterWaves })).toBe(true);
      expect(loadSettings().waterWaves).toBe(waterWaves);
    }
    saveSettings({ waterWaves: 'invalid' });
    expect(loadSettings().waterWaves).toBe(1);
  });

  it('en spillmodus sin stemning lagres ikke: endrer man en annen innstilling underveis, beholdes spillerens valg', () => {
    const settings = loadSettings();
    setChosenMood(settings, 'normal');
    setQuietMood(settings, 'uncanny'); // Noclip fra nivå 21
    settings.music = true;
    saveSettings(settings);
    expect(settings.mood).toBe('uncanny');
    expect(loadSettings()).toMatchObject({ mood: 'normal', music: true });
    setQuietMood(settings, 'abandoned');
    setQuietMood(settings, 'normal'); // tilbake: spillerens igjen
    setChosenMood(settings, 'nightmare'); // valgt selv underveis: det lagres
    saveSettings(settings);
    expect(loadSettings().mood).toBe('nightmare');
  });

  it('Daily level: rekordene lagres, og ødelagte oppføringer leses ikke', () => {
    expect(loadDaily()).toEqual({});
    expect(saveDaily({ '2026-10-29': { best: 250, plays: 2 } })).toBe(true);
    expect(loadDaily()).toEqual({ '2026-10-29': { best: 250, plays: 2 } });
    data.set('liminal.daily.v1', JSON.stringify({ '2026-10-28': { best: 'x' }, bad: { best: 1 }, '2026-10-27': { best: 90 } }));
    expect(loadDaily()).toEqual({ '2026-10-27': { best: 90, plays: 1 } });
    data.set('liminal.daily.v1', '{not json');
    expect(loadDaily()).toEqual({});
  });

  it('bruker fil-lagringen i programmet (liminalDesktop.store), migrerer fra localStorage og melder skrivefeil', () => {
    const deskData = new Map();
    const deskStore = {
      getItem: (key) => (deskData.has(key) ? deskData.get(key) : null),
      setItem: (key, value) => deskData.set(key, String(value)),
    };
    const oldLevel = createLevel({ name: 'Old browser room' });
    expect(saveRoom(oldLevel)).toBe(true); // skrevet til localStorage før oppgradering
    data.set('liminal.noclip.photos.v1', JSON.stringify({ 9: 'data:image/jpeg;base64,abc' }));

    vi.stubGlobal('liminalDesktop', { store: deskStore });
    expect(migrateLegacyStorage()).toBe(2);
    expect(deskData.has(ROOMS)).toBe(true);
    expect(loadRoom(oldLevel.id).name).toBe('Old browser room');
    expect(loadNoclipPhotos()).toEqual({ 9: 'data:image/jpeg;base64,abc' });
    expect(migrateLegacyStorage()).toBe(0); // ikke igjen når filene allerede finnes

    expect(saveNoclipPhotos({ 16: 'data:image/jpeg;base64,xyz' })).toBe(true);
    expect(JSON.parse(deskData.get('liminal.noclip.photos.v1'))).toEqual({ 16: 'data:image/jpeg;base64,xyz' });

    // Skrivefeil i programmet skal gi false og aldri tildele id.
    deskStore.setItem = () => { throw new Error('disk full'); };
    const failLevel = createLevel({ name: 'Should fail' });
    expect(saveRoom(failLevel)).toBe(false);
    expect(failLevel.id).toBeNull();
  });

  it('musikkvolum arver eldre volum når det mangler, og nye kontrollvalg valideres', () => {
    saveSettings({ volume: 0.45 });
    expect(loadSettings()).toMatchObject({ volume: 0.45, musicVolume: 0.45, invertY: false, toggleRun: false, crosshair: 'auto' });
    saveSettings({ volume: 0.8, musicVolume: 0.25, invertY: true, toggleRun: true, crosshair: 'on' });
    expect(loadSettings()).toMatchObject({ volume: 0.8, musicVolume: 0.25, invertY: true, toggleRun: true, crosshair: 'on' });
    saveSettings({ volume: 5, musicVolume: -1, crosshair: 'bogus' });
    expect(loadSettings()).toMatchObject({ volume: 1, musicVolume: 0, crosshair: 'auto' });
  });
});
