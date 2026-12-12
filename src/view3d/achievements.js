// Prestasjonene i gåmodus (core/achievements.js): sjekkes når noe skjer i Noclip (et brev, et nytt nivå, tilbake i butikken,
// slutten, når turen slutter), lagres med en gang og vises som en kort melding, én om gangen.
import { loadRuns, saveRuns } from '../core/storage.js';
import { newAchievements, withAchievements, withFact } from '../core/achievements.js';
import { t } from '../core/i18n.js';

const GAP = 3200; // ms mellom meldingene når flere kommer samtidig

/** Lagrer et faktum (core/achievements.js withFact) og sjekker prestasjonene. live: turen man er på ({ depth, distance }). */
export function noteAchievements(viewer, fact = null, live = {}) {
  if (viewer.explorer?.noclip?.run?.test) return []; // testtur (app/#noclip=57): ingenting tjenes eller lagres
  let runs = loadRuns();
  if (fact) runs = withFact(runs, fact);
  const fresh = newAchievements(runs, live);
  if (fact || fresh.length) saveRuns(fresh.length ? withAchievements(runs, fresh.map((a) => a.id)) : runs);
  for (const a of fresh) window.liminalDesktop?.unlockAchievement?.(a.id);
  fresh.forEach((a, k) => setTimeout(() => viewer.hud.flash(`🏆 ${t(a.label)}`, 3000), k * GAP));
  return fresh;
}
