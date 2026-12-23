// Det som bærer en i Noclip: taubanen på nivå 91 (view3d/cable-car.js) og T-banen inn til byen på nivå 3 (view3d/metro-ride.js).
// Hver ser selv etter sitt nivå (level.cable, level.metro) og gjør ingenting andre steder.
import { CableCar } from './cable-car.js';
import { MetroRide } from './metro-ride.js';

export class Rides {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.cable = new CableCar(noclip);
    this.metro = new MetroRide(noclip);
  }

  update(dt) {
    this.cable.update(dt);
    this.metro.update(dt);
  }

  stop() {
    this.cable.stop();
    this.metro.stop();
  }

  /** E: inn i eller ut av kabinen (T-banen har ingen E: dørene står åpne). */
  use() {
    return this.cable.use() || this.metro.use();
  }

  prompt() {
    return this.cable.prompt() ?? this.metro.prompt();
  }
}
