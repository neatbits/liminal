// Noclip klipper hvert område til sin side av skjøtene (world/clip.js), men bare shadere med mvPosition kan klippes.
// Uten den tegnes f.eks. lysstrålene fra nabonivået inn i området man står i (store lyse kiler på gulvet i kjøpesenteret).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const WORLD = join(import.meta.dirname, '../src/world');
const UNCLIPPED = new Set(['sky-dome.js', 'cloud-baker.js']); // himmelen hører til hele verdenen; skyene tegnes i en egen tekstur

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
}

describe('world shaders can be clipped', () => {
  it('every vertex shader in src/world has mvPosition', () => {
    const count = (src, re) => src.match(re)?.length ?? 0;
    const missing = files(WORLD).filter((f) => {
      const src = readFileSync(f, 'utf8');
      return count(src, /gl_Position\s*=/g) > count(src, /vec4 mvPosition/g) && !UNCLIPPED.has(f.split(/[\\/]/).pop());
    });
    expect(missing).toEqual([]);
  });
});
