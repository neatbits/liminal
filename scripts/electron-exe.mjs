// Electron under spillets eget navn. NVIDIA-driveren husker ikke ferdige skyggeleggere for electron.exe, så startet fra koden sto spillet
// i 0,2–2 s på de samme stedene hver gang; som «Liminal Simulator.exe» (navnet i release/) bare til de er laget én gang
// (docs/performance.md). Navnet er en hard lenke ved siden av electron.exe: tar ingen plass, og lages på nytt når Electron oppdateres.
import { existsSync, linkSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import electron from 'electron';

export function gameExe() {
  if (process.platform !== 'win32') return electron;
  const named = path.join(path.dirname(electron), 'Liminal Simulator.exe');
  try {
    const [a, b] = [statSync(electron), existsSync(named) ? statSync(named) : null];
    if (b && (a.size !== b.size || a.mtimeMs !== b.mtimeMs)) unlinkSync(named);
    if (!existsSync(named)) linkSync(electron, named);
    return named;
  } catch (error) {
    console.warn(`Using electron.exe (${error.message}): expect stutter between levels on NVIDIA cards.`);
    return electron;
  }
}
