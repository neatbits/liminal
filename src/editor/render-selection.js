// 2D plan overlays for selection marquee, paste ghost preview, selected object and symmetry axes.
import { TILE } from '../core/level.js';
import { OBJECTS, objectPose, FACING } from '../core/objects.js';

const ACCENT = '#1f7a72';
const SYM = '#c07a24';

/** Top-left cell where a clipboard stamps when centered on cursor cell [cx, cz]. */
export function pasteOrigin(clip, cell) {
  return [cell[0] - Math.floor(clip.w / 2), cell[1] - Math.floor(clip.h / 2)];
}

/** Dashed symmetry centerlines for Mirror X / Mirror Z. */
export function drawSymmetryAxes(ctx, view, level, mirrorX, mirrorZ) {
  if (!mirrorX && !mirrorZ) return;
  const [ox, oy] = view.toScreen(0, 0);
  const W = level.w * view.scale;
  const H = level.h * view.scale;
  ctx.save();
  ctx.strokeStyle = SYM;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  if (mirrorX) {
    const mx = Math.round(ox + W / 2) + 0.5;
    ctx.beginPath();
    ctx.moveTo(mx, oy);
    ctx.lineTo(mx, oy + H);
    ctx.stroke();
    drawPill(ctx, mx + 6, oy + 6, 'Mirror X', SYM);
  }
  if (mirrorZ) {
    const mz = Math.round(oy + H / 2) + 0.5;
    ctx.beginPath();
    ctx.moveTo(ox, mz);
    ctx.lineTo(ox + W, mz);
    ctx.stroke();
    drawPill(ctx, ox + 6, mz + 6, 'Mirror Z', SYM);
  }
  ctx.restore();
}

/** Selection rectangle (either active selection or drag preview). */
export function drawSelection(ctx, view, rect) {
  if (!rect) return;
  const [x0, y0] = view.toScreen(rect.x0, rect.z0);
  const w = (rect.x1 - rect.x0 + 1) * view.scale;
  const h = (rect.z1 - rect.z0 + 1) * view.scale;
  ctx.save();
  ctx.fillStyle = 'rgba(31, 122, 114, 0.12)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.75;
  ctx.setLineDash([5, 3]);
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w, h);
  ctx.setLineDash([]);
  // Corner handles
  ctx.fillStyle = ACCENT;
  for (const [cx, cy] of [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]]) {
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
  }
  drawPill(ctx, x0, y0 - 20, `${rect.x1 - rect.x0 + 1} × ${rect.z1 - rect.z0 + 1} m`, ACCENT);
  ctx.restore();
}

/** Highlight ring around a placed object currently inspected in Select mode. */
export function drawSelectedObject(ctx, view, level, index) {
  const o = index >= 0 ? level.objects?.[index] : null;
  if (!o || !OBJECTS[o.id]) return;
  const p = objectPose(level, o);
  const [x0, y0] = view.toScreen(p.x - p.w / 2, p.z - p.d / 2);
  const w = Math.max(8, p.w * view.scale);
  const h = Math.max(8, p.d * view.scale);
  const [cx, cy] = view.toScreen(p.x, p.z);
  const [fx, fz] = FACING[p.rot & 3];
  ctx.save();
  ctx.strokeStyle = ACCENT;
  ctx.fillStyle = 'rgba(31, 122, 114, 0.18)';
  ctx.lineWidth = 2;
  ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
  ctx.strokeRect(x0 - 2, y0 - 2, w + 4, h + 4);
  // Facing tick
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + fx * Math.max(8, view.scale * 0.45), cy + fz * Math.max(8, view.scale * 0.45));
  ctx.stroke();
  drawPill(ctx, x0 - 2, y0 - 22, OBJECTS[o.id].label, ACCENT);
  ctx.restore();
}

const PREVIEW_FILL = {
  [TILE.WALL]: 'rgba(90, 93, 98, 0.42)',
  [TILE.FLOOR]: 'rgba(239, 228, 184, 0.55)',
  [TILE.WATER]: 'rgba(90, 175, 210, 0.55)',
  [TILE.PILLAR]: 'rgba(69, 71, 75, 0.65)',
  [TILE.DOOR]: 'rgba(200, 137, 58, 0.65)',
  [TILE.STAIRS]: 'rgba(168, 132, 74, 0.62)',
  [TILE.CRAWL]: 'rgba(75, 69, 96, 0.55)',
};

/** Translucent paste ghost preview following the cursor. */
export function drawPastePreview(ctx, view, clip, hover) {
  if (!clip || !hover) return;
  const [ox, oz] = pasteOrigin(clip, [Math.floor(hover[0]), Math.floor(hover[1])]);
  const s = view.scale;
  const [px, py] = view.toScreen(ox, oz);
  ctx.save();
  for (let z = 0; z < clip.h; z++) {
    for (let x = 0; x < clip.w; x++) {
      const t = clip.layers.tiles[z * clip.w + x];
      ctx.fillStyle = PREVIEW_FILL[t] ?? PREVIEW_FILL[TILE.FLOOR];
      ctx.fillRect(px + x * s, py + z * s, s, s);
    }
  }
  ctx.fillStyle = 'rgba(31, 122, 114, 0.8)';
  for (const o of clip.objects) {
    const [cx, cy] = view.toScreen(ox + o.x + 0.5, oz + o.z + 0.5);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.5, s * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.75;
  ctx.setLineDash([5, 3]);
  ctx.strokeRect(px + 0.5, py + 0.5, clip.w * s, clip.h * s);
  ctx.setLineDash([]);
  drawPill(ctx, px, py - 20, `Paste ${clip.w} × ${clip.h} m · R rotate · H/V flip`, ACCENT);
  ctx.restore();
}

function drawPill(ctx, x, y, text, bg) {
  ctx.font = '600 11px system-ui, sans-serif';
  const tw = ctx.measureText(text).width + 12;
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, tw, 17);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x + 6, y + 12);
}
