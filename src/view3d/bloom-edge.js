// Bloomen (three.js UnrealBloomPass) leser utenfor bildet som kantpikselen, så en lampe som krysser skjermkanten,
// smører lyset sitt langs hele kanten og blinker når den forsvinner. Her gir oppslag utenfor bildet null i stedet
// (grafikkplanen, fase 1). Skyggeleggeren lappes ved oppstart; finnes ikke ankerteksten lenger (ny three.js), feiler
// det med en gang i stedet for å bli en stille feil.

const ANCHORS = ['texture2D( colorTexture, vUv + uvOffset )', 'texture2D( colorTexture, vUv - uvOffset )'];
const TAP = /* glsl */ `
vec4 bloomTap( vec2 p ) {
  vec2 inside = step( vec2( 0.0 ), p ) * step( p, vec2( 1.0 ) );
  return texture2D( colorTexture, p ) * ( inside.x * inside.y );
}
void main() {`;

/** Lapper blur-skyggeleggerne i en UnrealBloomPass. Kaster en feil om three.js har endret dem. */
export function bloomOffscreenZero(bloom) {
  for (const m of bloom.separableBlurMaterials) {
    let src = m.fragmentShader;
    if (!ANCHORS.every((a) => src.includes(a)) || !src.includes('void main() {')) {
      throw new Error('bloom-edge: UnrealBloomPass blur shader changed; update view3d/bloom-edge.js');
    }
    src = src.replace('void main() {', TAP);
    src = src.replace(ANCHORS[0], 'bloomTap( vUv + uvOffset )').replace(ANCHORS[1], 'bloomTap( vUv - uvOffset )');
    m.fragmentShader = src;
    m.needsUpdate = true;
  }
}

/**
 * Bloomen regnes som før, men blandes ikke inn i scenebufferet til slutt: sluttpasset legger den til (tBloom, view3d/film-shader.js).
 * Blandingen gikk ellers i et MSAA-buffer, som så måtte løses opp på nytt – farge og dybde, i full oppløsning.
 */
export function bloomWithoutBlend(bloom) {
  const quad = bloom._fsQuad;
  if (!quad?.render || !bloom.blendMaterial || !bloom.renderTargetsHorizontal) throw new Error('bloom-edge: UnrealBloomPass changed; update bloomWithoutBlend');
  const { render } = quad;
  quad.render = (renderer) => { if (quad.material !== bloom.blendMaterial) render.call(quad, renderer); };
}

/** Den ferdige gløden (alle trinnene lagt sammen), i halv oppløsning. */
export const bloomTexture = (bloom) => bloom.renderTargetsHorizontal[0].texture;
