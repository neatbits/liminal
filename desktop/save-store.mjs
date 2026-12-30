// Filbasert lagring i programmets brukermappe (saves/*.json) for Electron og Steam Auto-Cloud.
// Hver lagringsnøkkel har sitt eget filnavn, og skriving skjer atomisk (.tmp → rename) så en
// krasj eller lukking aldri etterlater en halvskrevet JSON-fil. Ren Node (fs), ingen Electron –
// testes i test/desktop-files.test.js.
import fs from 'node:fs';
import path from 'node:path';

/** Nøkler som lagres som egne JSON-filer i saves/ (samme nøkler som localStorage-laget). */
export const SAVE_FILES = Object.freeze({
  'liminal.rooms.v1': 'rooms.json',
  'liminal.draft.v1': 'draft.json',
  'liminal.settings.v1': 'settings.json',
  'liminal.progress.v1': 'progress.json',
  'liminal.daily.v1': 'daily.json',
  'liminal.runs.v1': 'runs.json',
  'liminal.chalk.v1': 'chalk.json',
  'liminal.arcade.v1': 'arcade.json',
  'liminal.noclip.photos.v1': 'noclip-photos.json',
  'liminal.photoboard.v1': 'photoboard.json',
  'liminal.dos.scores.v1': 'dos-scores.json',
});

export const SAVE_KEYS = Object.freeze(Object.keys(SAVE_FILES));

/** Mappen der spillerens filer bor – denne peker Steam Auto-Cloud på. */
export function saveDir(userData) {
  return path.join(userData, 'saves');
}

function fileForKey(userData, key) {
  const name = Object.hasOwn(SAVE_FILES, key) ? SAVE_FILES[key] : null;
  return name ? path.join(saveDir(userData), name) : null;
}

function readValidJson(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw) return null;
    JSON.parse(raw);
    return raw;
  } catch {
    return null;
  }
}

/** Leser én gyldig JSON-streng, med automatisk fallback til .bak hvis hovedfilen er korrupt eller tom. */
export function readSave(userData, key) {
  const file = fileForKey(userData, key);
  if (!file) return null;
  return readValidJson(file) ?? readValidJson(`${file}.bak`);
}

/** Leser alle eksisterende lagringsfiler inn i et oppslagsverk { [key]: raw }. */
export function loadAllSaves(userData) {
  const out = {};
  for (const key of SAVE_KEYS) {
    const raw = readSave(userData, key);
    if (raw !== null) out[key] = raw;
  }
  return out;
}

/**
 * Skriver én gyldig JSON-streng atomisk (.tmp → rename) med .bak-sikkerhetskopi av forrige gyldige versjon.
 * Returnerer true bare når filen faktisk ble skrevet på plass; ukjente nøkler, ugyldig JSON eller skrivefeil gir false.
 */
export function writeSave(userData, key, value) {
  const file = fileForKey(userData, key);
  if (!file || typeof value !== 'string') return false;
  try {
    JSON.parse(value);
  } catch {
    return false;
  }
  const dir = saveDir(userData);
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(dir, { recursive: true });
    if (readValidJson(file) !== null) {
      try { fs.copyFileSync(file, `${file}.bak`); } catch { /* fortsett selv om .bak feilet */ }
    }
    fs.writeFileSync(tmp, value, 'utf8');
    fs.renameSync(tmp, file);
    return true;
  } catch {
    try {
      fs.rmSync(tmp, { force: true });
    } catch {
      /* allerede borte */
    }
    return false;
  }
}

/** Asynkron variant av writeSave (.tmp → rename med .bak), så hovedprosessen og spillet aldri fryser ved lagring. */
export async function writeSaveAsync(userData, key, value) {
  const file = fileForKey(userData, key);
  if (!file || typeof value !== 'string') return false;
  try { JSON.parse(value); } catch { return false; }
  const dir = saveDir(userData);
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    await fs.promises.mkdir(dir, { recursive: true });
    try {
      const prev = await fs.promises.readFile(file, 'utf8');
      if (prev) { JSON.parse(prev); await fs.promises.copyFile(file, `${file}.bak`); }
    } catch { /* ny fil eller ugyldig tidligere fil */ }
    await fs.promises.writeFile(tmp, value, 'utf8');
    await fs.promises.rename(tmp, file);
    return true;
  } catch {
    await fs.promises.rm(tmp, { force: true }).catch(() => {});
    return false;
  }
}
