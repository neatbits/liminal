// Tester for sikkerhetskopier (.bak) i save-store.mjs og krasjlogg-rotasjon i crash-log.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { writeSave, readSave, saveDir, SAVE_FILES } from '../desktop/save-store.mjs';
import { appendCrashLog, logFile, MAX_LOG_BYTES } from '../desktop/crash-log.mjs';

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'liminal-safety-'));
}

describe('desktop save-store & crash-log', () => {
  it('tar .bak-sikkerhetskopi ved overskriving og faller tilbake ved korrupt hovedfil', () => {
    const dir = tmpDir();
    try {
      const key = 'liminal.runs.v1';
      expect(writeSave(dir, key, JSON.stringify({ v: 1 }))).toBe(true);
      expect(writeSave(dir, key, JSON.stringify({ v: 2 }))).toBe(true);
      const mainFile = path.join(saveDir(dir), SAVE_FILES[key]);
      expect(JSON.parse(readSave(dir, key))).toEqual({ v: 2 });
      // Simuler korrupt/halvskrevet hovedfil: readSave skal falle tilbake til .bak (v: 1).
      fs.writeFileSync(mainFile, '{broken-json', 'utf8');
      expect(JSON.parse(readSave(dir, key))).toEqual({ v: 1 });
      // Avviser ugyldig JSON ved skriving uten å ødelegge eksisterende .bak.
      expect(writeSave(dir, key, '{not-json')).toBe(false);
      expect(JSON.parse(readSave(dir, key))).toEqual({ v: 1 });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('skriver krasjlogg og roterer automatisk over 512 kB', () => {
    const dir = tmpDir();
    try {
      expect(appendCrashLog(dir, 'renderer', new Error('boom'))).toBe(true);
      const file = logFile(dir);
      expect(fs.readFileSync(file, 'utf8')).toContain('[renderer] Error: boom');
      fs.writeFileSync(file, 'x'.repeat(MAX_LOG_BYTES + 10), 'utf8');
      expect(appendCrashLog(dir, 'uncaughtException', 'after-rotate')).toBe(true);
      expect(fs.existsSync(`${file}.1`)).toBe(true);
      expect(fs.readFileSync(file, 'utf8')).toContain('after-rotate');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
