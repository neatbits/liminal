// Lagringsbakende for core/storage.js: bruker saves/*.json i programmet (window.liminalDesktop.store,
// desktop/save-store.mjs) når tilgjengelig, og faller tilbake til localStorage i nettleser og tester.
// Eksisterende data i localStorage migreres automatisk én gang ved oppstart i programmet.

export const STORAGE_KEYS = Object.freeze({
  ROOMS: 'liminal.rooms.v1',
  DRAFT: 'liminal.draft.v1',
  SETTINGS: 'liminal.settings.v1',
  PROGRESS: 'liminal.progress.v1',
  DAILY: 'liminal.daily.v1', // Daily level er tatt ut, men rekordene får ligge (og flyttes med) om den kommer tilbake
  RUNS: 'liminal.runs.v1',
  CHALK: 'liminal.chalk.v1',
  ARCADE: 'liminal.arcade.v1',
  PHOTOS: 'liminal.noclip.photos.v1',
  PHOTOBOARD: 'liminal.photoboard.v1',
  DOS_SCORES: 'liminal.dos.scores.v1',
});

const MIGRATE_KEYS = Object.values(STORAGE_KEYS);

function browserStore() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function store() {
  try {
    const desk = globalThis.liminalDesktop?.store;
    if (desk) {
      return {
        getItem(key) {
          const hit = desk.getItem(key);
          if (hit != null) return hit;
          const legacy = browserStore()?.getItem(key);
          if (legacy != null) {
            try {
              desk.setItem(key, legacy);
            } catch {
              /* returnerer likevel verdien; skriving prøves igjen senere */
            }
            return legacy;
          }
          return null;
        },
        setItem(key, value) {
          desk.setItem(key, value);
        },
      };
    }
    return browserStore();
  } catch {
    return null;
  }
}

export function readJSON(key, fallback) {
  try {
    const raw = store()?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    const storage = store();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Flytter eksisterende data fra nettleserens localStorage til saves/*.json i programmet (én gang per nøkkel). */
export function migrateLegacyStorage() {
  const desk = globalThis.liminalDesktop?.store;
  const legacy = browserStore();
  if (!desk || !legacy) return 0;
  let moved = 0;
  for (const key of MIGRATE_KEYS) {
    try {
      if (desk.getItem(key) != null) continue;
      const raw = legacy.getItem(key);
      if (raw == null) continue;
      desk.setItem(key, raw);
      moved++;
    } catch {
      /* én feil stanser ikke resten */
    }
  }
  return moved;
}
