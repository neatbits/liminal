// Levende 16mm arkiv-lysbildeshow rett på det digre 3D-kinolerretet (nivå 28, The Cinema):
// når spilleren slår på kinoprojektoren med spaken, tennes projektorstrålen og de 5 kornete
// sepia-lysbildene fra byggingen av Meridian Prototype IV ruller sakte over lerretet med
// 16mm-flimmer, filmkorn, riper og mekanisk klikk ved hvert bildebytte — ingen popup-dialog.
import * as THREE from 'three';
import { FACING } from '../core/object-pose.js';
import { posed } from '../view3d/pose-cache.js';
import { createLightBeam } from '../view3d/moment-fx.js';

export const ARCHIVE_SLIDES = [
  {
    code: 'REEL 01 / 05 · 1983',
    caption: 'Foundation Pour — Sector 0 Basin. Forty-eight concrete piers sunk before any road was named.',
    draw(g, w, h) {
      g.fillStyle = '#d4cbb8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8b8373'; g.fillRect(0, h * 0.62, w, h * 0.38);
      for (let i = 0; i < 9; i++) {
        const x = w * (0.065 + i * 0.102), bh = h * (0.22 + ((i * 29) % 75) / 300);
        g.fillStyle = i % 2 ? '#4d483f' : '#3a3630';
        g.fillRect(x, h * 0.62 - bh, w * 0.045, bh);
      }
      g.strokeStyle = '#2d2a24'; g.lineWidth = Math.max(3, w * 0.006);
      g.beginPath(); g.moveTo(w * 0.60, h * 0.62); g.lineTo(w * 0.60, h * 0.16); g.lineTo(w * 0.87, h * 0.23); g.stroke();
    },
  },
  {
    code: 'REEL 02 / 05 · 1984',
    caption: 'Line 0 Platform Calibration. Empty carriages ran every eleven minutes for fourteen months.',
    draw(g, w, h) {
      g.fillStyle = '#24211c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5f594d'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.38, h * 0.52); g.lineTo(w * 0.62, h * 0.52); g.lineTo(w, h); g.fill();
      g.strokeStyle = '#cfc5ae'; g.lineWidth = Math.max(2, w * 0.004);
      g.beginPath(); g.moveTo(w * 0.42, h * 0.52); g.lineTo(w * 0.14, h); g.moveTo(w * 0.58, h * 0.52); g.lineTo(w * 0.86, h); g.stroke();
      for (let i = 0; i < 5; i++) {
        const t = i / 4, y = h * (0.18 + t * 0.26), rw = w * (0.16 - t * 0.09);
        g.fillStyle = 'rgba(244,234,208,0.82)'; g.fillRect(w / 2 - rw / 2, y, rw, Math.max(3, h * (0.026 - t * 0.013)));
      }
    },
  },
  {
    code: 'REEL 03 / 05 · 1986',
    caption: 'Aerial Pass 04 — Unapproved Towers. Two blocks circled in grease pencil did not exist on Monday.',
    draw(g, w, h) {
      g.fillStyle = '#c8bfac'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#9b9382'; g.fillRect(0, h * 0.58, w, h * 0.42);
      const specs = [[0.04, 0.25, 0.082], [0.14, 0.42, 0.094], [0.26, 0.32, 0.075], [0.36, 0.50, 0.11], [0.50, 0.37, 0.086], [0.61, 0.55, 0.113], [0.75, 0.40, 0.098], [0.87, 0.30, 0.09]];
      for (const [xf, hf, wf] of specs) {
        const x = w * xf, bh = h * hf, bw = w * wf;
        g.fillStyle = '#3f3b34'; g.fillRect(x, h * 0.72 - bh, bw, bh);
        g.fillStyle = 'rgba(240,232,210,0.45)';
        for (let r = h * 0.028; r < bh - h * 0.03; r += h * 0.048) {
          for (let c = w * 0.012; c < bw - w * 0.016; c += w * 0.024) g.fillRect(x + c, h * 0.72 - bh + r, w * 0.012, h * 0.026);
        }
      }
      g.strokeStyle = '#9c2d26'; g.lineWidth = Math.max(4, w * 0.008);
      g.beginPath(); g.ellipse(w * 0.665, h * 0.44, w * 0.086, h * 0.24, 0.1, 0, Math.PI * 2); g.stroke();
    },
  },
  {
    code: 'REEL 04 / 05 · 1987',
    caption: 'Planning Table (1:200). Draftsmen noted new plaster blocks glued overnight behind locked doors.',
    draw(g, w, h) {
      g.fillStyle = '#332f28'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b9b09e'; g.beginPath(); g.moveTo(w * 0.09, h * 0.88); g.lineTo(w * 0.25, h * 0.42); g.lineTo(w * 0.75, h * 0.42); g.lineTo(w * 0.91, h * 0.88); g.fill();
      for (let i = 0; i < 14; i++) {
        const x = w * (0.265 + (i % 7) * 0.074), y = h * (0.48 + Math.floor(i / 7) * 0.16), th = h * (0.06 + ((i * 17) % 34) / 300);
        g.fillStyle = '#e8e0cf'; g.fillRect(x, y - th, w * 0.04, th);
        g.fillStyle = '#6c6558'; g.fillRect(x + w * 0.04, y - th + h * 0.01, w * 0.012, th - h * 0.01);
      }
    },
  },
  {
    code: 'REEL 05 / 05 · 1991',
    caption: 'Appendix H — Anchor Storefront. Lease photo of Home & Home before interior duplication began.',
    draw(g, w, h) {
      g.fillStyle = '#ccc3b0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#645e53'; g.fillRect(0, h * 0.68, w, h * 0.32);
      g.fillStyle = '#dfd8c7'; g.fillRect(w * 0.13, h * 0.42, w * 0.74, h * 0.26);
      g.fillStyle = '#2c2924'; g.fillRect(w * 0.11, h * 0.38, w * 0.78, h * 0.045);
      g.fillRect(w * 0.37, h * 0.25, w * 0.26, h * 0.115);
      g.fillStyle = '#ece3cc'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(h * 0.062)}px Georgia, serif`;
      g.fillText('HOME & HOME', w / 2, h * 0.308);
      g.fillStyle = '#38342e';
      for (let xf = 0.17; xf < 0.81; xf += 0.094) {
        if (Math.abs(xf - 0.465) > 0.055) g.fillRect(w * xf, h * 0.47, w * 0.07, h * 0.19);
      }
    },
  },
];

/** Tegner ett arkivlysbilde med 16mm-korn, riper, vignett og valgfri kinotekst. */
export function paintArchiveSlide(canvas, idx, { frame = 0, cinemaOverlay = false } = {}) {
  const g = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const slide = ARCHIVE_SLIDES[idx % ARCHIVE_SLIDES.length];
  g.save();
  // Diskret 16mm vertikal projektor-sitring.
  const jitterY = cinemaOverlay ? (((frame * 17) % 5) - 2) * 0.8 : 0;
  g.translate(0, jitterY);
  slide.draw(g, w, h);
  g.restore();

  // 16mm-korn og en og annen tynn filmripe.
  const grain = cinemaOverlay ? 2400 : 1400;
  for (let i = 0; i < grain; i++) {
    g.fillStyle = i & 1 ? 'rgba(255,250,235,0.09)' : 'rgba(20,16,12,0.11)';
    g.fillRect((i * 73 + idx * 31 + frame * 19) % w, (i * 139 + idx * 17 + frame * 29) % h, 2, 2);
  }
  if (cinemaOverlay && frame % 3 !== 0) {
    const sx = ((frame * 137 + idx * 89) % (w - 80)) + 40;
    g.fillStyle = 'rgba(255,248,230,0.12)';
    g.fillRect(sx, 0, 1.5, h);
  }

  // Varm 16mm vignett.
  const vig = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(14,11,8,0.62)');
  g.fillStyle = vig;
  g.fillRect(0, 0, w, h);

  if (cinemaOverlay) {
    // Filmramme, spoletittel øverst og lesbar tekstlinje nederst på det store kinolerretet.
    g.fillStyle = 'rgba(14, 12, 10, 0.72)';
    g.fillRect(28, 22, 290, 38);
    g.fillRect(0, h - 68, w, 68);
    g.fillStyle = '#e7d7b0';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = '700 20px ui-monospace, Consolas, monospace';
    g.fillText(slide.code, 42, 41);
    g.fillStyle = '#f3ebd6';
    g.textAlign = 'center';
    g.font = '600 18px Georgia, serif';
    g.fillText(slide.caption, w / 2, h - 34, w - 72);
    g.strokeStyle = 'rgba(10, 8, 6, 0.85)';
    g.lineWidth = 18;
    g.strokeRect(4, 4, w - 8, h - 8);
  }
}

const SLIDE_TIME = 6.5; // sekunder per bilde på kinolerretet
const BLINK_TIME = 0.14; // kort lukker-blunk ved bildebytte

/**
 * Starter det levende 16mm lysbildeshowet rett oppå 3D-kinolerretet (`cinemascreen`) på nivå 28.
 * @returns {{ update(dt): void, dispose() }}
 */
export function createCinemaSlideshow(world, level, screenObj, { boothObj = null, onAdvance = null } = {}) {
  const sp = posed(level, screenObj);
  const sc = screenObj.scale ?? 1;
  const [fx, fz] = FACING[sp.rot & 3];
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 480 });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const screenGeo = new THREE.PlaneGeometry(9.4 * sc, 4.0 * sc);
  const screenMat = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: true, side: THREE.DoubleSide });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.name = 'cinemaSlideshow';
  screenMesh.position.set(sp.x + fx * (0.19 * sc), sp.y + 2.2 * sc, sp.z + fz * (0.19 * sc));
  screenMesh.rotation.y = Math.atan2(fx, fz);
  world.group.add(screenMesh);

  // Lysende projektorlinse i maskinromvinduet mens fremviseren går.
  let lensMesh = null;
  if (boothObj) {
    const bp = posed(level, boothObj);
    const [bfx, bfz] = FACING[bp.rot & 3];
    lensMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false, side: THREE.DoubleSide }),
    );
    lensMesh.position.set(bp.x + bfx * 0.18, bp.y + 0.45, bp.z + bfz * 0.18);
    lensMesh.rotation.y = Math.atan2(bfx, bfz);
    world.group.add(lensMesh);
  }

  let t = 0, slideIdx = 0, frame = 0, nextGrain = 0;
  paintArchiveSlide(canvas, 0, { frame: 0, cinemaOverlay: true });
  map.needsUpdate = true;
  screenMat.color.setScalar(0.05);

  return {
    update(dt) {
      t += dt;
      const idx = Math.floor(t / SLIDE_TIME) % ARCHIVE_SLIDES.length;
      const inSlide = t % SLIDE_TIME;
      const changed = idx !== slideIdx;
      if (changed) {
        slideIdx = idx;
        onAdvance?.(slideIdx);
      }
      // Oppdater 16mm filmkorn ~6 ganger i sekundet for ekte projektorfølelse uten GPU-kostnad.
      if (changed || t >= nextGrain) {
        nextGrain = t + 0.16;
        frame += 1;
        paintArchiveSlide(canvas, slideIdx, { frame, cinemaOverlay: true });
        map.needsUpdate = true;
      }
      // Varm opp pæren de første 0,45 s, kort mørkt lukkerblunk ved bildebytte, pluss diskret 16mm-flimmer.
      const warmup = Math.min(1, t / 0.45);
      const shutter = inSlide < BLINK_TIME && t > BLINK_TIME ? 0.12 : 1;
      const flicker = 0.94 + 0.06 * Math.sin(t * 42) * Math.cos(t * 17);
      screenMat.color.setScalar(warmup * shutter * flicker);
    },
    dispose() {
      screenMesh.removeFromParent();
      screenGeo.dispose();
      screenMat.dispose();
      map.dispose();
      if (lensMesh) {
        lensMesh.removeFromParent();
        lensMesh.geometry.dispose();
        lensMesh.material.dispose();
      }
    },
  };
}

/**
 * 16mm bordprojektor (`archiveprojector`) som lyser rett på lerretet på føtter (`tripodscreen`) i City Archive.
 * @returns {{ update(dt): void, next(): void, dispose(): void }}
 */
export function createTripodProjection(world, level, projObj, screenObj, { onAdvance = null } = {}) {
  const pp = posed(level, projObj), sp = posed(level, screenObj);
  const [pfx, pfz] = FACING[pp.rot & 3], [sfx, sfz] = FACING[sp.rot & 3];
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 600 });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const screenGeo = new THREE.PlaneGeometry(2.12, 1.28);
  const screenMat = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: true, side: THREE.DoubleSide });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.name = 'tripodSlideshow';
  screenMesh.position.set(sp.x + sfx * 0.022, sp.y + 1.62, sp.z + sfz * 0.022);
  screenMesh.rotation.y = Math.atan2(sfx, sfz);
  world.group.add(screenMesh);

  const lensPos = [pp.x + pfx * 0.23, pp.y + 0.12, pp.z + pfz * 0.23];
  const lensGeo = new THREE.CircleGeometry(0.032, 14);
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false, side: THREE.DoubleSide });
  const lensMesh = new THREE.Mesh(lensGeo, lensMat);
  lensMesh.position.set(...lensPos);
  lensMesh.rotation.y = Math.atan2(pfx, pfz);
  world.group.add(lensMesh);

  const beam = createLightBeam(world, {
    from: lensPos,
    to: [sp.x + sfx * 0.05, sp.y + 1.62, sp.z + sfz * 0.05],
    radius: 0.92, color: 0xfff3d8, opacity: 0.055, light: 0.65, flicker: true,
  });

  let t = 0, slideIdx = 0, frame = 0, nextGrain = 0, slideElapsed = 0;
  paintArchiveSlide(canvas, 0, { frame: 0, cinemaOverlay: true });
  map.needsUpdate = true;
  screenMat.color.setScalar(0.05);

  const advance = () => {
    slideIdx = (slideIdx + 1) % ARCHIVE_SLIDES.length;
    slideElapsed = 0;
    frame += 1;
    paintArchiveSlide(canvas, slideIdx, { frame, cinemaOverlay: true });
    map.needsUpdate = true;
    onAdvance?.(slideIdx);
  };

  return {
    next: advance,
    update(dt) {
      t += dt; slideElapsed += dt;
      beam.update(dt);
      if (slideElapsed >= SLIDE_TIME) advance();
      else if (t >= nextGrain) {
        nextGrain = t + 0.16; frame += 1;
        paintArchiveSlide(canvas, slideIdx, { frame, cinemaOverlay: true });
        map.needsUpdate = true;
      }
      const warmup = Math.min(1, t / 0.35);
      const shutter = slideElapsed < BLINK_TIME && t > BLINK_TIME ? 0.12 : 1;
      const flicker = 0.94 + 0.06 * Math.sin(t * 42) * Math.cos(t * 17);
      screenMat.color.setScalar(warmup * shutter * flicker);
    },
    dispose() {
      beam.dispose();
      screenMesh.removeFromParent(); screenGeo.dispose(); screenMat.dispose(); map.dispose();
      lensMesh.removeFromParent(); lensGeo.dispose(); lensMat.dispose();
    },
  };
}
