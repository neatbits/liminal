// Buede gangbroer og balkonger i 2D-skissen: tegner dekke, rekkverkskanter, søyler og høyde,
// samt en levende forhåndsvisning mens man drar ut en ny bro med broverktøyet.
import { compileBridge } from '../core/curved-bridges.js';
import { bridgeProblem, buildFreeBridge } from '../core/curved-bridge-edit.js';

const FILL = 'rgba(232, 210, 158, 0.78)';
const PREVIEW_FILL = 'rgba(31, 122, 114, 0.28)';
const BAD_FILL = 'rgba(192, 73, 47, 0.24)';
const EDGE = '#7a5a30';
const ACCENT = '#1f7a72';
const RED = '#c0492f';

function drawCompiled(ctx, view, c, { fill = FILL, stroke = EDGE, alpha = 1, dashed = false, showLabel = true } = {}) {
  if (!c.outline.length) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  c.outline.forEach(([x, z], i) => {
    const [sx, sy] = view.toScreen(x, z);
    if (i) ctx.lineTo(sx, sy);
    else ctx.moveTo(sx, sy);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, view.scale * 0.12);
  if (dashed) ctx.setLineDash([view.scale * 0.4, view.scale * 0.25]);
  for (const rail of c.rails) {
    ctx.beginPath();
    rail.pts.forEach(([x, z], i) => {
      const [sx, sy] = view.toScreen(x, z);
      if (i) ctx.lineTo(sx, sy);
      else ctx.moveTo(sx, sy);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Støttesøyler som små runde prikker under broen.
  if (c.pillars.length && view.scale >= 5) {
    ctx.fillStyle = stroke;
    for (const [px, pz] of c.pillars) {
      const [sx, sy] = view.toScreen(px, pz);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, view.scale * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Høydeetikett midt på broen når man er zoomet inn.
  if (showLabel && view.scale >= 7) {
    const [mx, mz] = c.kind === 'bow'
      ? [c.center[0], c.center[1] + c.dir * 1.4]
      : [
          (c.left[c.left.length >> 1][0] + c.right[c.right.length >> 1][0]) / 2,
          (c.left[c.left.length >> 1][1] + c.right[c.right.length >> 1][1]) / 2,
        ];
    const [sx, sy] = view.toScreen(mx, mz);
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = stroke;
    ctx.fillText(`${c.y.toFixed(1)} m`, sx, sy);
  }
  ctx.restore();
}

function drawBadge(ctx, view, pt, text, bad) {
  const [x, y] = view.toScreen(pt[0], pt[1]);
  ctx.save();
  ctx.font = '600 11px system-ui, sans-serif';
  const tw = ctx.measureText(text).width + 12;
  ctx.fillStyle = bad ? RED : ACCENT;
  ctx.fillRect(x + 10, y - 22, tw, 17);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x + 16, y - 10);
  ctx.restore();
}

/** Tegner alle buede gangbroer/balkonger i rommet, og eventuelt broen som dras ut akkurat nå. */
export function drawBridges(ctx, view, level, preview = null) {
  for (const b of level.bridges ?? []) drawCompiled(ctx, view, compileBridge(b));
  if (!preview?.points || preview.points.length < 2) return;
  const problem = bridgeProblem(level, preview.points, preview);
  const b = buildFreeBridge(level, preview.points, preview);
  const c = compileBridge(b);
  drawCompiled(ctx, view, c, {
    fill: problem ? BAD_FILL : PREVIEW_FILL,
    stroke: problem ? RED : ACCENT,
    alpha: 0.9,
    dashed: !!problem,
    showLabel: false,
  });
  const end = b.points[b.points.length - 1];
  const text = problem ?? `${b.y.toFixed(1)} m · ${b.width} m wide · ${b.length.toFixed(0)} m`;
  drawBadge(ctx, view, end, text, !!problem);
}
