// Etterbehandling: scenen i lineær HDR (half-float, MSAA), bloom for lysrørene, og sluttpasset (view3d/film-shader.js):
// eksponering, tonekurve (core/tone-curve.js), fargebehandling per tema og stemning (core/grades.js), vignett, filmkorn,
// kromatisk aberrasjon, valgfritt VHS-utseende og dithering. Uten SMAA er alt etter bloomen ett pass; med SMAA ligger
// SMAA mellom tonekurven og resten. Grafikkplanen, fase 1. Kontaktskyggen (fase 4, view3d/ao-pass.js) regnes fra
// dybden rett etter scenen og ganges inn i sluttpasset. TAA (fase 5, view3d/taa-pass.js) kommer etter den, før bloom.
// Bare scenen har MSAA og dybde (sceneTarget); passene etter skriver i enkle bufre, og bloomen legges til i sluttpasset
// (tBloom) i stedet for å blandes inn i scenen. Ellers kostet hvert pass en ny MSAA-oppløsning av farge og dybde.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { NEUTRAL } from '../core/grades.js';
import { FILM } from '../core/tone-curve.js';
import { filmUniforms, filmMaterial, filmDefines } from './film-shader.js';
import { ContactShadowPass } from './ao-pass.js';
import { SunbeamsPass } from './sunbeams-pass.js';
import { DofPass } from './dof-pass.js';
import { TemporalPass } from './taa-pass.js';
import { bloomOffscreenZero, bloomWithoutBlend, bloomTexture } from './bloom-edge.js';

const BLOOM_RADIUS = 0.45; // gløden rundt lysene; temaer kan ha sin egen (bloomRadius)

export function createPostFX(renderer, scene, camera) {
  let beforeRender, afterRender, portalRender;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const sceneTarget = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true, resolveStencilBuffer: false });
  sceneTarget.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedInt248Type); // dybde + stencil (kontaktskygge og portaler)
  sceneTarget.depthTexture.format = THREE.DepthStencilFormat;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthBuffer: false }));
  const { renderTarget1: postA, renderTarget2: postB } = composer;
  composer.readBuffer = sceneTarget; // scenen tegnes i readBuffer (RenderPass)
  composer.swapBuffers = () => { // etter det første passet er scenebufferet ute av bruk resten av bildet
    composer.readBuffer = composer.writeBuffer;
    composer.writeBuffer = composer.readBuffer === postA ? postB : postA;
  };
  const renderPass = new RenderPass(scene, camera);
  const baseRender = renderPass.render.bind(renderPass);
  renderPass.render = (r, writeBuffer, readBuffer, deltaTime, maskActive) => {
    if (portalRender?.(r, renderPass.scene, renderPass.camera, readBuffer)) return;
    baseRender(r, writeBuffer, readBuffer, deltaTime, maskActive);
  };
  const contact = new ContactShadowPass(camera);
  contact.enabled = false;
  const beams = new SunbeamsPass(camera);
  beams.enabled = false;
  const taa = new TemporalPass();
  taa.enabled = false;
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.5, BLOOM_RADIUS, 1.05);
  bloomOffscreenZero(bloom); // lyse ting blinker ikke i skjermkanten
  bloomWithoutBlend(bloom);
  const dof = new DofPass(camera); // dybdeskarphet bare i Fotomodus og Kikkert
  const u = filmUniforms();
  const film = new ShaderPass(filmMaterial(u)); // tonekurven og fargebehandlingen, og uten SMAA også resten
  const smaa = new SMAAPass(); // etter tonemappingen (som SMAA forventer), før filmkornet (som ellers ble «glattet»)
  smaa.enabled = false;
  const finish = new ShaderPass(filmMaterial(u, { film: false })); // bare med SMAA
  finish.enabled = false;
  composer.addPass(renderPass);
  composer.addPass(contact);
  composer.addPass(beams);
  composer.addPass(taa);
  composer.addPass(bloom);
  composer.addPass(dof);
  composer.addPass(film);
  composer.addPass(smaa);
  composer.addPass(finish);
  contact.output = u.tAO; // byttes hvert bilde (view3d/ao-pass.js)
  u.tAO.value = contact.texture;
  u.tBeams.value = beams.texture;
  u.tBloom.value = dof.material.uniforms.tBloom.value = bloomTexture(bloom);
  const setPasses = (withSmaa, ao, withBeams) => {
    if (smaa.enabled === withSmaa && contact.enabled === ao && beams.enabled === withBeams) return;
    smaa.enabled = finish.enabled = withSmaa;
    contact.enabled = ao;
    beams.enabled = withBeams;
    film.material.defines = filmDefines({ finish: !withSmaa, ao, beams: withBeams });
    film.material.needsUpdate = true;
  };

  /** Ett bilde: speilene og proben, scenen, og passene etter. */
  function draw(time) {
    scene.updateMatrixWorld(); // én gang per bilde: speilene, vannet og scenen tegner alle de samme plasseringene
    scene.matrixWorldAutoUpdate = false;
    beforeRender?.();
    u.uTime.value = time;
    u.uExposure.value = renderer.toneMappingExposure; // eksponeringen per tema og sone (view3d/look-ease.js)
    composer.readBuffer = sceneTarget;
    composer.writeBuffer = postA;
    // Med dybdeskarphet må gløden inn før uskarpheten (view3d/dof-pass.js), ellers i sluttpasset.
    u.uBloomOn.value = bloom.enabled && !dof.enabled ? 1 : 0;
    dof.material.uniforms.uBloomOn.value = bloom.enabled ? 1 : 0;
    if (contact.enabled || beams.enabled || dof.enabled) {
      u.tDepth.value = sceneTarget.depthTexture;
      dof.material.uniforms.tDepth.value = sceneTarget.depthTexture;
      u.uNear.value = renderPass.camera.near;
      u.uFar.value = renderPass.camera.far;
    }
    const cam = renderPass.camera;
    if (taa.enabled) taa.begin(cam, time);
    composer.render();
    if (taa.enabled) taa.end(cam);
  }

  return {
    composer,
    setBeforeRender(fn, after) { [beforeRender, afterRender] = [fn, after]; },
    setPortalRender(fn) { portalRender = fn; },
    setCamera(cam) {
      renderPass.camera = contact.camera = beams.camera = dof.camera = cam;
      contact.invalidate();
      taa.invalidate();
    },
    setDof(aperture = 0, focus = 0) {
      dof.setDof(aperture, focus);
    },
    /** Forhåndskompilerer dybdeskarphet-shaderen (kikkert og fotomodus) så første høyreklikk aldri hakker. */
    warm() {
      if (!renderer.compileAsync) return Promise.resolve();
      const du = dof.material.uniforms;
      du.tDiffuse.value ??= sceneTarget.texture;
      du.tDepth.value ??= sceneTarget.depthTexture;
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dof.material);
      const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(postA);
      try {
        return renderer.compileAsync(quad, ortho, scene).finally(() => quad.geometry.dispose());
      } finally {
        renderer.setRenderTarget(before);
      }
    },
    setSun(dir, strength = 0, color = null) {
      beams.setSun(dir, strength);
      if (color) u.uBeamColor.value.set(...color);
    },
    setSize(w, h, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      sceneTarget.setSize(w * pixelRatio, h * pixelRatio);
      u.uRes.value.set(w * pixelRatio, h * pixelRatio);
      u.uHalf.value.copy(contact.blurMaterial.uniforms.uHalf.value);
      u.uQuarter.value.copy(beams.material.uniforms.uQuarter.value);
    },
    /** look: { bloom, bloomRadius?, grain, vignette, aberration, vhs, grade (core/grades.js) } */
    setLook(look) {
      bloom.strength = look.bloom;
      bloom.radius = look.bloomRadius ?? BLOOM_RADIUS; // temaets (Level 0: stram glød rundt lyspanelene)
      u.uGrain.value = look.grain;
      u.uVignette.value = look.vignette;
      u.uAberration.value = look.aberration;
      u.uVhs.value = look.vhs ? 1 : 0;
      const grade = look.grade ?? NEUTRAL;
      u.uLift.value.set(...grade.lift);
      u.uGain.value.set(...grade.gain);
      u.uSat.value = grade.sat;
      u.uContrast.value = grade.contrast;
    },
    /**
     * full = bloom (og MSAA ×4 med mindre aa sier noe annet); aa: { msaa, smaa, curve } fra grafikkinnstillingene
     * (core/graphics.js). SMAA tar det MSAA ikke når: flimmer i glans og tynne linjer inne i flatene.
     * curve: tonekurven (core/tone-curve.js CURVES). ao: kontaktskyggen (view3d/ao-pass.js). taa: tidsbasert
     * kantutjevning (view3d/taa-pass.js; da uten MSAA).
     */
    setQuality(full, { msaa = full, smaa: withSmaa = false, curve = 'neutral', ao = false, sunbeams = false, taa: withTaa = false } = {}) {
      bloom.enabled = full;
      if (taa.enabled !== withTaa) taa.invalidate();
      taa.enabled = withTaa;
      setPasses(withSmaa, ao, sunbeams);
      const isFilm = curve === 'film';
      u.uCurve.value = isFilm ? 1 : 0;
      u.uFilmGain.value = FILM.GAIN;
      u.uFilmS.value = isFilm ? FILM.S : 0;
      const samples = msaa ? 4 : 0;
      if (sceneTarget.samples === samples) return;
      sceneTarget.samples = samples;
      sceneTarget.dispose(); // lages på nytt med det nye antallet ved neste bilde
    },
    render(time) {
      try {
        draw(time);
      } finally {
        afterRender?.();
        scene.matrixWorldAutoUpdate = true;
        composer.readBuffer = sceneTarget; // skyggeleggere kompileres mot dette mellom bildene (view3d/zone-show.js)
      }
    },
    dispose() {
      composer.dispose();
      sceneTarget.dispose();
      bloom.dispose();
      dof.dispose();
      contact.dispose();
      beams.dispose();
      taa.dispose();
      smaa.dispose();
      film.dispose();
      finish.dispose();
    },
  };
}
