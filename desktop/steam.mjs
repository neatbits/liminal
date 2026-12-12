// Valgfri Steamworks-bro i hovedprosessen (desktop/main.mjs): kobler prestasjonene
// (core/achievements.js) til Steam hvis `steamworks.js` er installert og Steam kjører.
// Uten `steamworks.js` eller Steam (utvikling, --check, offline) er alt trygt stille.
import { readSave } from './save-store.mjs';

const ID_RE = /^[A-Z0-9_]{2,64}$/;

/** Leser allerede tjente prestasjons-ID-er fra saves/runs.json for ettersynkronisering til Steam. */
export function savedAchievementIds(userData) {
  try {
    const raw = readSave(userData, 'liminal.runs.v1');
    if (!raw) return [];
    const data = JSON.parse(raw);
    const map = data?.achievements;
    if (!map || typeof map !== 'object') return [];
    return Object.keys(map).filter((id) => ID_RE.test(id));
  } catch {
    return [];
  }
}

/**
 * Initialiserer Steamworks hvis pakken finnes. appId kan utelates når spillet startes fra Steam
 * (eller med steam_appid.txt ved siden av programmet). Returnerer alltid et trygt grensesnitt.
 */
export async function initSteam(userData, { appId = null, enabled = true } = {}) {
  const noop = { active: false, unlock: () => false, sync: () => 0 };
  if (!enabled) return noop;
  let mod;
  try {
    mod = await import('steamworks.js');
  } catch {
    return noop; // ikke installert ennå – spillet fungerer helt fint uten
  }
  try {
    const api = mod.default ?? mod;
    const client = appId ? api.init(Number(appId)) : api.init();
    const unlock = (id) => {
      if (typeof id !== 'string' || !ID_RE.test(id)) return false;
      try {
        return Boolean(client?.achievement?.activate?.(id));
      } catch {
        return false;
      }
    };
    const sync = (ids = savedAchievementIds(userData)) => ids.reduce((n, id) => n + (unlock(id) ? 1 : 0), 0);
    sync();
    return { active: true, unlock, sync };
  } catch {
    return noop; // Steam kjører ikke eller mangler app-id
  }
}
