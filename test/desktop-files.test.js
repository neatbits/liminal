import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { START, fileFor, isFeedback, isExternal, insteadOfFrontPage } from '../desktop/files.mjs';
import { loadWindowState, saveWindowState } from '../desktop/window-state.mjs';
import { SAVE_FILES, loadAllSaves, readSave, saveDir, writeSave, writeSaveAsync } from '../desktop/save-store.mjs';
import { initSteam, savedAchievementIds } from '../desktop/steam.mjs';
import fs from 'node:fs';
import os from 'node:os';

const root = path.resolve('dist');

describe('programmet (Electron): adressene', () => {
  it('app://liminal/ er bygget i dist/, mapper gir index.html, og programmet starter i simulatoren', () => {
    expect(fileFor(START, root)).toBe(path.join(root, 'app', 'index.html'));
    expect(fileFor('app://liminal/', root)).toBe(path.join(root, 'index.html'));
    expect(fileFor('app://liminal/about/', root)).toBe(path.join(root, 'about', 'index.html'));
    expect(fileFor('app://liminal/assets/app-1.js?v=2#x', root)).toBe(path.join(root, 'assets', 'app-1.js'));
    expect(fileFor('app://liminal/assets/My%20Font.woff2', root)).toBe(path.join(root, 'assets', 'My Font.woff2'));
  });

  it('ingenting utenfor bygget eller fra andre verter', () => {
    // «..» normaliseres bort eller blir værende inne i bygget – aldri en fil utenfor dist/.
    for (const url of ['app://liminal/../package.json', 'app://liminal/%2e%2e/package.json', 'app://liminal/assets/..%2f..%2fpackage.json', 'app://liminal/assets/..%5c..%5cpackage.json']) {
      const file = fileFor(url, root);
      expect(file === null || file.startsWith(root + path.sep), `${url} → ${file}`).toBe(true);
    }
    for (const url of [
      'app://other/app/index.html',
      'file:///C:/Windows/win.ini',
      'https://liminalsimulator.com/',
      'app://liminal/%E0%A4%A',
      'not a url',
    ]) {
      expect(fileFor(url, root), url).toBeNull();
    }
  });

  it('tilbakemeldinger går til nettstedet, og lenker ut åpnes i nettleseren', () => {
    expect(isFeedback('app://liminal/api/feedback.php')).toBe(true);
    expect(isFeedback('app://other/api/feedback.php')).toBe(false);
    expect(isFeedback('app://liminal/api/feedback-lib.php')).toBe(false);
    expect(isExternal('https://sketchfab.com/3d-models/x')).toBe(true);
    expect(isExternal('mailto:hello@liminalsimulator.com')).toBe(true);
    expect(isExternal('app://liminal/about/')).toBe(false);
  });

  it('forsiden vises ikke i programmet: lenker dit går til simulatoren', () => {
    for (const url of ['app://liminal/', 'app://liminal/index.html', 'app://liminal/?x=1#top']) expect(insteadOfFrontPage(url), url).toBe(START);
    for (const url of ['app://liminal/about/', 'app://liminal/app/', START, 'https://liminalsimulator.com/', 'app://other/', 'not a url']) {
      expect(insteadOfFrontPage(url), url).toBeNull();
    }
  });
});

describe('programmet (Electron): fullskjerm', () => {
  it('starter i fullskjerm, husker F11-valget, og en ødelagt fil gir standard', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liminal-window-'));
    try {
      expect(loadWindowState(dir)).toEqual({ fullscreen: true }); // første oppstart
      expect(saveWindowState(dir, { fullscreen: false })).toBe(true);
      expect(loadWindowState(dir)).toEqual({ fullscreen: false });
      saveWindowState(dir, { fullscreen: true });
      expect(loadWindowState(dir)).toEqual({ fullscreen: true });
      fs.writeFileSync(path.join(dir, 'window.json'), '{ ødelagt');
      expect(loadWindowState(dir)).toEqual({ fullscreen: true });
      fs.writeFileSync(path.join(dir, 'window.json'), '{"fullscreen":"ja"}');
      expect(loadWindowState(dir)).toEqual({ fullscreen: true });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('programmet (Electron): filbasert lagring og Steam-bro', () => {
  it('skriver og leser kjente lagringsnøkler som JSON-filer i saves/, og avviser ukjente nøkler', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liminal-saves-'));
    try {
      expect(loadAllSaves(dir)).toEqual({});
      expect(readSave(dir, 'liminal.rooms.v1')).toBeNull();
      expect(writeSave(dir, '../evil.json', '{}')).toBe(false);
      expect(writeSave(dir, 'liminal.rooms.v1', 123)).toBe(false);
      expect(writeSave(dir, 'liminal.rooms.v1', '[{"id":"a"}]')).toBe(true);
      expect(writeSave(dir, 'liminal.noclip.photos.v1', '{"9":"data:image/jpeg;base64,xx"}')).toBe(true);
      expect(writeSave(dir, 'liminal.photoboard.v1', '{"storefront":{"dataUrl":"data:image/jpeg;base64,aa"}}')).toBe(true);
      expect(writeSave(dir, 'liminal.dos.scores.v1', '{"relay":120}')).toBe(true);
      expect(fs.existsSync(path.join(saveDir(dir), SAVE_FILES['liminal.rooms.v1']))).toBe(true);
      expect(readSave(dir, 'liminal.rooms.v1')).toBe('[{"id":"a"}]');
      expect(loadAllSaves(dir)).toEqual({
        'liminal.rooms.v1': '[{"id":"a"}]',
        'liminal.noclip.photos.v1': '{"9":"data:image/jpeg;base64,xx"}',
        'liminal.photoboard.v1': '{"storefront":{"dataUrl":"data:image/jpeg;base64,aa"}}',
        'liminal.dos.scores.v1': '{"relay":120}',
      });
      // Atomisk skriving etterlater ingen .tmp-filer.
      expect(fs.readdirSync(saveDir(dir)).filter((f) => f.endsWith('.tmp'))).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('skriver asynkront atomisk med .bak-kopi uten .tmp-rester', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liminal-saves-async-'));
    try {
      expect(await writeSaveAsync(dir, '../evil.json', '{}')).toBe(false);
      expect(await writeSaveAsync(dir, 'liminal.runs.v1', '{ ugyldig')).toBe(false);
      expect(await writeSaveAsync(dir, 'liminal.runs.v1', '{"v":1}')).toBe(true);
      expect(await writeSaveAsync(dir, 'liminal.runs.v1', '{"v":2}')).toBe(true);
      expect(readSave(dir, 'liminal.runs.v1')).toBe('{"v":2}');
      expect(fs.readFileSync(path.join(saveDir(dir), 'runs.json.bak'), 'utf8')).toBe('{"v":1}');
      expect(fs.readdirSync(saveDir(dir)).filter((f) => f.endsWith('.tmp'))).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('leser allerede tjente prestasjoner fra saves/runs.json og degraderer stille uten steamworks.js', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liminal-steam-'));
    try {
      expect(savedAchievementIds(dir)).toEqual([]);
      writeSave(dir, 'liminal.runs.v1', JSON.stringify({ achievements: { NOCLIPPED: '2026-12-04', POOL_GOLDEN: '2026-12-04', bad: '2026-12-04' } }));
      expect(savedAchievementIds(dir)).toEqual(['NOCLIPPED', 'POOL_GOLDEN']);
      const steam = await initSteam(dir);
      expect(steam.active).toBe(false);
      expect(steam.unlock('NOCLIPPED')).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
