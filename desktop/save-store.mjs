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

/** Leser én rå JSON-streng, eller null hvis filen ikke finnes eller ikke kan leses. */
export function readSave(userData, key) {
  const file = fileForKey(userData, key);
  if (!file) return null;
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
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
 * Skriver én rå JSON-streng atomisk (.tmp → rename). Returnerer true bare når filen faktisk ble
 * skrevet på plass; ukjente nøkler, ikke-strenger eller skrivefeil gir false.
 */
export function writeSave(userData, key, value) {
  const file = fileForKey(userData, key);
  if (!file || typeof value !== 'string') return false;
  const dir = saveDir(userData);
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(dir, { recursive: true });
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
