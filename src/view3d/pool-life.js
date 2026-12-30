// Endene lever litt i Pool Day: personlighetene (core/pool-ducks.js TRAITS, styrt i world/duck-traits.js) – den som bare kommer fram om
// natten, er borte om dagen; den som følger etter, får vite hvor man svømmer – og andemøtet en sjelden natt (core/pool-wonders.js
// meetingAt): endene i det øvre bassenget legger seg i en ring. Ingen beskjed om det; ser man det, telles det (view3d/pool-keep.js).
import { traitOf } from '../core/pool-ducks.js';
import { meetingAt } from '../core/pool-wonders.js';
import { CYCLE } from '../core/day-arc.js';

export class PoolLife {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.kinds = -1; // hvor mange sorter traits ble regnet for
    this.met = null; // natten møtet sist ble sett
  }

  /** Hver ramme før endene flytter seg: personlighetene, hvor man svømmer, og møtet. day: core/day-arc.js dayAt. */
  update(t, day) {
    const run = this.run, loop = run.loop, rec = run.keep.rec;
    if (!loop || !rec) return;
    const pd = run.run.level.poolDay;
    if (!loop.traits || this.kinds !== rec.kinds.length) {
      this.kinds = rec.kinds.length;
      loop.traits = rec.kinds.map(traitOf); // and nr. i er sort nr. i (core/pool-ducks.js kindFor)
    }
    loop.hide = pd.hide;
    const night = day.night >= 0.5;
    for (const d of loop.ducks) d.away = loop.traits[d.i] === 'night' && !night;
    const w = run.ex.v.walk.walker;
    const pool = run._inside(pd.basin) && w.floorY < pd.basin.water ? 'upper' : run._inside(pd.lower) ? 'lower' : null;
    loop.player = pool ? { pool, at: [w.x, w.z] } : null;
    const m = meetingAt(t);
    const { basin } = pd;
    loop.meeting = m ? { centre: [(basin.x0 + basin.x1 + 1) / 2, (basin.z0 + basin.z1 + 1) / 2] } : null;
    // Er man der når ringen har samlet seg (et stykke ut i møtet), er den sett – én gang per natt.
    const k = Math.floor(t / CYCLE);
    if (m && m.p > 0.3 && this.met !== k) {
      this.met = k;
      run.keep.sawMeeting();
    }
  }

  stop() {
    this.kinds = -1;
    this.met = null;
  }
}
