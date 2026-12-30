// Fotomodus: tar et bilde av 3D-visningen slik den ser ut nå, med valgfri stil (clean, vhs, cctv, polaroid)
// og valgfritt vannmerke (ikke i programmet), og lagrer eller deler det.
import { recordPhotoFind } from './photo-finds.js';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const pad = (n) => String(n).padStart(2, '0');

export const PHOTO_STYLES = Object.freeze([
  ['clean', 'Clean'],
  ['vhs', 'VHS 1997'],
  ['cctv', 'CCTV'],
  ['polaroid', 'Polaroid'],
]);

/** VHS-stempelet, som i HUD-en: et falskt 90-tallsår og ekte klokkeslett. */
export function vhsStamp(d = new Date()) {
  return `${MONTHS[d.getMonth()]}. ${pad(d.getDate())} 1997  ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Filnavn som «liminal-the-mall-20261018-031422.png». */
export function photoName(roomName, d = new Date(), ext = 'png') {
  const plain = String(roomName || 'room').toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').normalize('NFKD').replace(/\p{M}/gu, '');
  const slug = plain.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'room';
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `liminal-${slug}-${stamp}.${ext}`;
}

function siteName() {
  const host = location.hostname;
  return !host || host === 'localhost' || /^[\d.]+$/.test(host) ? 'liminalsimulator.com' : host.replace(/^www\./, '');
}

function text(ctx, s, x, y, size, align = 'left', rgb = '255, 255, 255') {
  ctx.font = `${size}px VT323, ui-monospace, monospace`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(255, 0, 80, 0.45)';
  ctx.fillText(s, x + size * 0.08, y);
  ctx.fillStyle = 'rgba(0, 200, 255, 0.38)';
  ctx.fillText(s, x - size * 0.08, y);
  ctx.fillStyle = `rgba(${rgb}, 0.92)`;
  ctx.fillText(s, x, y);
}

/** Tegner stilen (vhs, cctv, polaroid) oppå lerretet. */
function applyStyle(ctx, W, H, mode, name) {
  const u = H / 22;
  ctx.textBaseline = 'alphabetic';
  if (mode === 'vhs') {
    text(ctx, 'PLAY ▶', u * 0.9, u * 1.8, u);
    text(ctx, 'SP', u * 0.9, H - u * 2.1, u);
    text(ctx, vhsStamp(), W - u * 0.9, H - u * 0.9, u, 'right');
    if (name) text(ctx, name.toUpperCase(), u * 0.9, H - u * 0.9, u * 0.8);
  } else if (mode === 'cctv') {
    ctx.fillStyle = 'rgba(20, 46, 30, 0.14)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    const m = u * 0.8, b = u * 1.4;
    ctx.strokeStyle = 'rgba(180, 240, 195, 0.55)';
    ctx.lineWidth = Math.max(2, u * 0.08);
    for (const [cx, cy, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx, cy + sy * b); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * b, cy); ctx.stroke();
    }
    text(ctx, '● REC  CAM-04', u * 1.1, u * 1.9, u * 0.95, 'left', '210, 255, 220');
    text(ctx, vhsStamp(), W - u * 1.1, H - u * 1.1, u * 0.9, 'right', '210, 255, 220');
    if (name) text(ctx, name.toUpperCase(), u * 1.1, H - u * 1.1, u * 0.8, 'left', '210, 255, 220');
  } else if (mode === 'polaroid') {
    ctx.fillStyle = 'rgba(255, 238, 204, 0.08)';
    ctx.fillRect(0, 0, W, H);
    const side = Math.round(Math.min(W, H) * 0.045);
    const bottom = Math.round(H * 0.15);
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(0, 0, W, side);
    ctx.fillRect(0, 0, side, H);
    ctx.fillRect(W - side, 0, side, H);
    ctx.fillRect(0, H - bottom, W, bottom);
    ctx.strokeStyle = 'rgba(40, 34, 28, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(side, side, W - side * 2, H - side - bottom);
    ctx.fillStyle = '#3a342c';
    ctx.font = `italic ${Math.round(bottom * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.fillText(name || 'Liminal Simulator', side * 1.1, H - bottom * 0.42);
    ctx.textAlign = 'right';
    ctx.font = `${Math.round(bottom * 0.24)}px ui-monospace, monospace`;
    ctx.fillStyle = '#6c6356';
    ctx.fillText(vhsStamp().slice(0, 12), W - side * 1.1, H - bottom * 0.44);
  }
}

/**
 * Lager bildet. Tegner en ny ramme rett før kopieringen (WebGL-bufferet er bare gyldig i
 * samme oppgave). width/height beskjærer til et annet format (f.eks. 1200 × 630).
 * @returns {Promise<Blob>}
 */
export async function takePhoto(viewer, { width, height, vhs = true, style, name = '', type = 'image/png', quality = 0.9 } = {}) {
  await document.fonts?.load('32px VT323').catch(() => {});
  viewer.postfx.render(viewer.time);
  const src = viewer.renderer.domElement;
  const W = Math.round(width ?? src.width);
  const H = Math.round(height ?? src.height);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const s = Math.max(W / src.width, H / src.height);
  const sw = W / s;
  const sh = H / s;
  ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, W, H);
  const mode = style ?? (vhs ? 'vhs' : 'clean');
  applyStyle(ctx, W, H, mode, name);
  const u = H / 22;
  // Vannmerket er for bilder som deles fra nettsiden; i programmet (Steam-skjermbilder) er det borte.
  if (!globalThis.liminalDesktop && mode !== 'polaroid') {
    ctx.globalAlpha = 0.55;
    text(ctx, siteName(), W - u * 0.9, mode === 'vhs' ? H - u * 2.1 : H - u * 0.8, u * 0.6, 'right');
    ctx.globalAlpha = 1;
  }
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the photo.'))), type, quality));
}

/** Fotomodus (P) i visningen: bilde av det man ser, med valgt stil (clean / vhs / cctv / polaroid). */
export async function shootPhoto(viewer, style) {
  if (!viewer.world || viewer._shooting) return;
  viewer._shooting = true;
  try {
    const chosen = style ?? viewer.photoStyle ?? (viewer.mode === 'walk' && viewer.settings.vhs ? 'vhs' : 'clean');
    const blob = await takePhoto(viewer, { style: chosen, name: viewer.level?.name });
    viewer.hud.photoFlash();
    if (viewer.walk.sound && viewer.mode === 'walk') viewer.audio.shutter();
    const result = await savePhoto(blob, photoName(viewer.level?.name));
    const saved = globalThis.liminalDesktop ? 'Photo saved to Pictures › Liminal Simulator' : 'Photo saved to your downloads';
    const found = recordPhotoFind(viewer);
    if (!found && result !== 'cancelled') viewer.hud.flash(result === 'shared' ? 'Photo shared' : saved);
  } catch (e) {
    viewer.hud.flash(e.message);
  } finally {
    viewer._shooting = false;
  }
}

/** Deler bildet (mobil: delingsmenyen) eller laster det ned. Returnerer 'shared' | 'saved'. */
export async function savePhoto(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  if (!globalThis.liminalDesktop && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Liminal Simulator' });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'saved';
}
