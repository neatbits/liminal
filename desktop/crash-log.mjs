// Lokal krasj- og feillogg for PC-programmet (desktop/main.mjs): skriver til <userData>/logs/liminal.log
// med automatisk rotasjon ved 512 kB så filen aldri vokser ubegrenset. Ren Node (fs), testes i Node.
import fs from 'node:fs';
import path from 'node:path';

export const MAX_LOG_BYTES = 512 * 1024;

export function logFile(userData) {
  return path.join(userData, 'logs', 'liminal.log');
}

/** Skriver én tidsstemplet linje til krasjloggen (kaster aldri unntak). */
export function appendCrashLog(userData, tag, detail) {
  if (!userData) return false;
  const file = logFile(userData);
  const text = detail instanceof Error ? `${detail.name}: ${detail.message}\n${detail.stack ?? ''}` : String(detail ?? '');
  const line = `[${new Date().toISOString()}] [${tag}] ${text.trim().slice(0, 4000)}\n`;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    try {
      const st = fs.statSync(file);
      if (st.size > MAX_LOG_BYTES) fs.renameSync(file, `${file}.1`);
    } catch {
      // Ingen eksisterende loggfil å rotere ennå.
    }
    fs.appendFileSync(file, line, 'utf8');
    return true;
  } catch {
    return false;
  }
}
