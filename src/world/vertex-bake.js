// Lyset i hjørnene på en gjenstand som står i verdenen (world/object-light.js): fra punktene, plasseringen og lysfeltet til ferdige
// lister. Kjøres i en bakgrunnstråd (world/bake-worker.js) eller her og nå. Ren logikk, uten three.js.

// Nærliggende punkter deler lysprøve (bufret i feltet): 5 cm og normaltrinn på 0,25. Delt på heltall, så verdiene ligger eksakt på
// gitteret og får tallnøkkel (light-grid.js).
const q = (v, s) => Math.round(v * s) / s;

/**
 * job: { pos, nor (3 tall per hjørne), matrix (16 tall, som THREE.Matrix4.elements), normals (9 tall, normalmatrisen), doubleSided }.
 * run(ms) gjør så mange hjørner den rekker og returnerer true når alle er bakt; out er { light, flick, backLight, backFlick }.
 */
export function vertexBaker({ pos, nor, matrix: e, normals: r, doubleSided }, field) {
  const count = pos.length / 3;
  const out = {
    light: new Float32Array(count * 3), flick: new Float32Array(count * 4),
    backLight: doubleSided ? new Float32Array(count * 3) : null, backFlick: doubleSided ? new Float32Array(count * 4) : null,
  };
  // Gjenstandsprøver deler siktlinjer mellom normaler og sider (lighting.js objectSample).
  const sample = field.objectSample ?? ((x, y, z, a, b, c, both) =>
    both ? [field.sample(x, y, z, a, b, c), field.sample(x, y, z, -a, -b, -c)] : field.sample(x, y, z, a, b, c));
  const write = (light, flick, s, i) => {
    for (let k = 0; k < 3; k++) light[i * 3 + k] = s[k];
    for (let k = 0; k < 4; k++) flick[i * 4 + k] = s[3 + k];
  };
  let i = 0;
  return {
    out,
    run(ms) {
      const end = performance.now() + ms;
      while (i < count) {
        const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
        const [a, b, c] = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
        const nx = r[0] * a + r[3] * b + r[6] * c, ny = r[1] * a + r[4] * b + r[7] * c, nz = r[2] * a + r[5] * b + r[8] * c;
        const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        const at = [
          q(e[0] * x + e[4] * y + e[8] * z + e[12], 20), q(e[1] * x + e[5] * y + e[9] * z + e[13], 20), q(e[2] * x + e[6] * y + e[10] * z + e[14], 20),
          q(nx * l, 4), q(ny * l, 4), q(nz * l, 4),
        ];
        if (doubleSided) {
          const [s, back] = sample(...at, true);
          write(out.light, out.flick, s, i);
          write(out.backLight, out.backFlick, back, i);
        } else write(out.light, out.flick, sample(...at), i);
        i++;
        if ((i & 63) === 0 && performance.now() > end) break;
      }
      return i >= count;
    },
  };
}
