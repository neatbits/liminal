// Forteller sidene at de kjører i programmet (startmenyen, ingen reklameplass på forsiden) og lar
// dem avslutte det (Quit), bytte fullskjerm, lagre til saves/*.json (Steam Auto-Cloud) og melde
// prestasjoner til Steam. Ingen Node-tilgang for sidene (contextIsolation + sandbox).
const { contextBridge, ipcRenderer } = require('electron');

const initial = ipcRenderer.sendSync('liminal:store:loadAll') || {};
const cache = new Map(Object.entries(initial));

contextBridge.exposeInMainWorld('liminalDesktop', {
  platform: process.platform,
  quit: () => ipcRenderer.send('liminal:quit'),
  toggleFullscreen: () => ipcRenderer.send('liminal:fullscreen'),
  setWindowSize: (w, h) => ipcRenderer.send('liminal:windowSize', w, h),
  unlockAchievement: (id) => ipcRenderer.send('liminal:achievement', id),
  logError: (detail) => ipcRenderer.send('liminal:logError', String(detail ?? '').slice(0, 4000)),
  store: {
    getItem(key) {
      return cache.has(key) ? cache.get(key) : null;
    },
    setItem(key, value) {
      const raw = String(value);
      cache.set(key, raw);
      ipcRenderer.send('liminal:store:setAsync', key, raw);
    },
  },
});
