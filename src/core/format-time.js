// Tid i resultatene (Spot the wrong, The Descent, rekordene): «4:07», eller «1:02:07» over en time. Ren logikk.

/** «4:07» (eller «1:02:07»). */
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const pad = (n) => String(n).padStart(2, '0');
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
