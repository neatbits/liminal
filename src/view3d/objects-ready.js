// Venter på at gjenstandene i verdenen er lastet og bakt (world/objects.js, ready) mens skjermen er svart: med mye større
// tidsbudsjett per bilde (world/frame-budget.js boostBudget), og en tekst midt på skjermen om det tar mer enn et øyeblikk.
// Brukes av Noclip for butikken (view3d/noclip.js), der møblene ellers dukket opp ett og ett i mange sekunder.
import { boostBudget } from '../world/frame-budget.js';

const NOTE = 500; // ms før teksten vises
const LONGEST = 30000; // ms: lenger venter vi ikke – da vises det som er klart

/** Løses når gjenstandene er på plass (eller etter LONGEST). text: det som står på skjermen imens. */
export async function objectsReady(viewer, text = 'Loading …') {
  const ready = viewer.world?.objects?.ready;
  if (!ready) return;
  const note = setTimeout(() => viewer.hud.setLoading(true, text), NOTE);
  boostBudget(true);
  try {
    await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, LONGEST))]);
  } finally {
    clearTimeout(note);
    boostBudget(false);
    viewer.hud.setLoading(false);
  }
}
