// Skyggeleggerne beholdes når et nivå i Noclip kastes. three.js sletter et program når det siste materialet som bruker det er borte,
// og de fleste nivåene trenger de samme: fra nivå 5 var over halvparten laget før på samme tur, og driveren brukte 0,1–1,8 s på hver
// om igjen. Et tomt materiale med samme oppskrift holder programmet i live. Det tar lite plass; teksturer og geometri holdes ikke.
import * as THREE from 'three';

const MAX = 300; // så mange materialer holdes; de som er brukt for lengst siden, slippes først

/** Samme oppskrift, uten verdiene (uniformene peker på teksturene). */
function recipe(material) {
  const { uniforms } = material;
  material.uniforms = {}; // copy() ville klonet teksturene
  try {
    const kept = new THREE.ShaderMaterial().copy(material);
    kept.uniforms = {};
    return kept;
  } finally {
    material.uniforms = uniforms;
  }
}

/** Bare vanlige ShaderMaterial: onBeforeCompile kan ha egne referanser til det siste materialet den ble kalt for. */
const keepable = (m) => m?.isShaderMaterial && !m.isRawShaderMaterial && !Object.hasOwn(m, 'onBeforeCompile');

export class ProgramKeep {
  constructor(max = MAX) {
    this.max = max;
    this.kept = new Map(); // program → materialet som holder det, det som er brukt sist, bakerst
  }

  /** Etter at object er bedt kompilert. compile(material): ber om det samme for et annet materiale (programmet finnes alt). */
  hold(renderer, object, compile) {
    for (const material of [object.material].flat()) {
      const program = keepable(material) && renderer.properties.get(material).currentProgram;
      if (!program) continue;
      let holder = this.kept.get(program);
      if (holder) this.kept.delete(program);
      else {
        holder = recipe(material);
        compile(holder);
        if (renderer.properties.get(holder).currentProgram !== program) { // en annen variant: ikke noe å holde på
          holder.dispose();
          continue;
        }
      }
      this.kept.set(program, holder);
    }
    while (this.kept.size > this.max) {
      const [program, holder] = this.kept.entries().next().value;
      this.kept.delete(program);
      holder.dispose();
    }
  }
}
