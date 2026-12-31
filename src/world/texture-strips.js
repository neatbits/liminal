// Store DataTexture-er lastes opp i striper, én per bilde, i stedet for i ett kall: lyskartatlaset (world/lightmapper.js, to på opptil
// 4096 × 1152) tok 80–110 ms per tekstur i ett kall på et integrert grafikkort (ANGLE/D3D11) – et hakk midt i gåingen i Noclip
// (scripts/measure-noclip-seams.mjs). three.js reserverer plassen (texStorage2D uten data: source.dataReady = false), og stripene
// skrives med texSubImage2D; mipmapene lages til slutt. Canvas lastes opp i ett kall: å lese dem ut (getImageData) koster mer
// enn det sparer når canvaset ligger på grafikkortet (0,3 s første gang).
import * as THREE from 'three';

const BYTES = 1 << 20; // per bilde (1 MB: 64 rader à 4096 teksler RGBA8)

/** Radene [y, y + h) som RGBA8, eller null om teksturen ikke kan leses slik (bare vanlige 2D-DataTexture-er uten flipY). */
function rowsOf(texture) {
  const { image } = texture;
  if (!texture.isDataTexture || texture.flipY || texture.format !== THREE.RGBAFormat || texture.type !== THREE.UnsignedByteType) return null;
  if (!(image?.data instanceof Uint8Array) || !image.width) return null;
  return (y, h) => image.data.subarray(y * image.width * 4, (y + h) * image.width * 4);
}

const nextFrame = () => new Promise((next) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(next) : next()));
const uploaded = (renderer, texture) => renderer.properties.get(texture).__version === texture.version;

/** Laster opp texture litt om gangen (små og andre slags teksturer i ett kall); løses når alt er oppe eller teksturen er kastet. */
export function uploadInStrips(renderer, texture) {
  if (renderer.properties && uploaded(renderer, texture)) return Promise.resolve(); // oppe allerede (bufrede temateksturer)
  const rows = rowsOf(texture);
  const { width, height } = texture.image ?? {};
  if (!rows || width * height * 4 <= BYTES || typeof requestAnimationFrame !== 'function') {
    renderer.initTexture(texture);
    return Promise.resolve();
  }
  texture.source.dataReady = false;
  renderer.initTexture(texture); // bare plassen (og mipmap-nivåene)
  texture.source.dataReady = true;
  const gl = renderer.getContext();
  const handle = renderer.properties.get(texture).__webglTexture;
  const step = Math.max(1, Math.floor(BYTES / (width * 4)));
  let y = 0;
  return new Promise((done) => {
    const next = () => {
      if (!handle || renderer.properties.get(texture).__webglTexture !== handle) return done(); // kastet underveis
      const h = Math.min(step, height - y);
      const data = rows(y, h);
      renderer.state.bindTexture(gl.TEXTURE_2D, handle); // gjennom three.js, så bufferet av bindingene stemmer
      renderer.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); // three.js husker innstillingene mellom teksturene
      renderer.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      renderer.state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
      y += h;
      if (y < height) return void requestAnimationFrame(next);
      if (texture.generateMipmaps && texture.minFilter !== THREE.LinearFilter && texture.minFilter !== THREE.NearestFilter) gl.generateMipmap(gl.TEXTURE_2D);
      done();
    };
    next();
  });
}

/**
 * Et stort bilde fra en fil (himmelen): pakkes ut utenfor hovedtråden (createImageBitmap) og skrives i striper. Lastes teksturen
 * opp på vanlig vis imens, stoppes det her.
 */
export async function uploadImage(renderer, texture) {
  if (uploaded(renderer, texture)) return;
  await texture.image.decode?.().catch(() => {}); // ellers pakkes bildet ut på hovedtråden (37 ms for et himmelbilde)
  if (uploaded(renderer, texture)) return;
  const bitmap = await createImageBitmap(texture.image, { imageOrientation: texture.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (!uploaded(renderer, texture)) await bitmapStrips(renderer, texture, bitmap);
  bitmap.close();
}

/** Skriver et ferdig utpakket bilde (som ikke skal snus) i striper, én per bilde. */
async function bitmapStrips(renderer, texture, bitmap) {
  const { width, height } = bitmap;
  texture.source.dataReady = false;
  renderer.initTexture(texture);
  texture.source.dataReady = true;
  const gl = renderer.getContext();
  const handle = renderer.properties.get(texture).__webglTexture;
  const step = Math.max(1, Math.floor(BYTES / (width * 4)));
  for (let y = 0; y < height; y += step) {
    if (!handle || renderer.properties.get(texture).__webglTexture !== handle) return; // kastet underveis
    const { state } = renderer;
    state.bindTexture(gl.TEXTURE_2D, handle);
    // Gjennom three.js: den husker innstillingene mellom teksturene.
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, Math.min(step, height - y), gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    if (y + step >= height && texture.generateMipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    await nextFrame();
  }
}

/** Teksturene materialene i object bruker (kart og uniformer). */
export function texturesOf(object) {
  const found = new Set();
  object.traverse((o) => {
    for (const m of [o.material ?? []].flat()) {
      if (m.map?.isTexture) found.add(m.map);
      for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture) found.add(u.value);
    }
  });
  return [...found];
}

let turn = Promise.resolve(); // én kø for alle gjenstandene: flere gjøres klare samtidig, og da ble det flere teksturer i samme bilde

/** Laster opp teksturene i object som ikke er oppe ennå, én per bilde (render-mål og video hoppes over). */
export function uploadTextures(renderer, object) {
  return (turn = turn.then(() => uploadAll(renderer, object)).catch((e) => console.warn(e)));
}

async function uploadAll(renderer, object) {
  for (const t of texturesOf(object)) {
    if (!pending(renderer, t)) continue;
    await uploadOne(renderer, t);
    await nextFrame(); // én per bilde
  }
}

/** Et bilde som er klart, men ikke oppe (render-mål og video hoppes over). */
const pending = (renderer, t) => !(t.isRenderTargetTexture || t.isVideoTexture || t.isCubeTexture || t.isDepthTexture || !t.image || !t.version || uploaded(renderer, t));

/** Laster opp én tekstur på den måten som gir kortest bilder: store filer og bitmaps i striper, resten som uploadInStrips. */
export async function uploadOne(renderer, t) {
  if (!pending(renderer, t)) return;
  const bitmap = typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap && t.format === THREE.RGBAFormat && t.type === THREE.UnsignedByteType;
  const file = typeof HTMLImageElement !== 'undefined' && t.image instanceof HTMLImageElement && t.image.width * t.image.height * 4 >= BYTES;
  if (file) await uploadImage(renderer, t); // pakkes ut utenfor hovedtråden
  else if (bitmap && t.image.width * t.image.height * 4 > BYTES) await bitmapStrips(renderer, t, t.image);
  else await uploadInStrips(renderer, t);
}
