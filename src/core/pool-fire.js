// Peisen i Pool Day brenner ned (view3d/pool-controls.js, Fire på kontrollbordet og vedkurven: view3d/pool-rest.js): en kubbe brenner en
// stund, så ligger glørne en stund til, så er den slukket. Legger man på en kubbe, brenner den igjen, og flere kubber brenner lenger (opp
// til en grense). Ekte tid, ikke klokka. fire er som på bordet: 0 slukket, 1 glør, 2 brenner. Ren logikk.

/** LOG: sekunder en kubbe brenner; MAX: så mye ved det er plass til; EMBERS: hvor lenge glørne ligger. */
export const FIRE = Object.freeze({ LOG: 300, MAX: 1200, EMBERS: 150 });

/** Peisen etter dt sekunder: { fire, fuel (sekunder med flammer igjen), embers (sekunder med glør igjen) }. */
export function burnDown(f, dt) {
  if (f.fire === 2) {
    const fuel = f.fuel - dt;
    return fuel > 0 ? { ...f, fuel } : { fire: 1, fuel: 0, embers: Math.max(0, FIRE.EMBERS + fuel) };
  }
  if (f.fire === 1) {
    const embers = f.embers - dt;
    return embers > 0 ? { ...f, embers } : { fire: 0, fuel: 0, embers: 0 };
  }
  return { fire: 0, fuel: 0, embers: 0 };
}

/** En kubbe til: den brenner (og glør etterpå), og det som var igjen, brenner i tillegg. */
export function addLog(f) {
  return { fire: 2, fuel: Math.min(FIRE.MAX, (f.fire === 2 ? f.fuel : 0) + FIRE.LOG), embers: 0 };
}

/** Peisen slik bordet satte den (fire 0–2): tent fra bordet brenner én kubbe, glør fra bordet ligger EMBERS sekunder. */
export function setFire(fire) {
  return fire === 2 ? addLog({ fire: 0 }) : fire === 1 ? { fire: 1, fuel: 0, embers: FIRE.EMBERS } : { fire: 0, fuel: 0, embers: 0 };
}
