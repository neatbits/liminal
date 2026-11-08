// Grafikken til kiosken (props-kiosk.js), tegnet på canvas: lysskiltet, disken, menytavla, kjøleskapsdøra og brusautomaten.
// Nøkternt og brukt, ikke tegneserie: dempede farger, ujevnt lys bak plasten (rørene når ikke helt ut, av og til er ett dødt),
// døde fluer i bunnen av lyskassen, falmede bilder, slitt laminat og en tavle der én rute har sluknet. Egen grafikk – ingen
// kjente logoer eller varemerker.
import { drawIcon, round } from './props-kiosk-icons.js';
import { canvasTexture, rng, speckle, streaks, scuffs, vignette } from './props-kiosk-wear.js';

export { canvasTexture };

const SANS = 'Arial, Helvetica, sans-serif';
const NARROW = '"Arial Narrow", "Roboto Condensed", Arial, sans-serif';

/** Lysskiltet: navnet i offwhite på kioskens farge, lys fra to rør bak plasten, mørke ender og fluer i bunnen. dim: ett rør er dødt. */
export function signTexture(sign, seed, dim = false) {
  const rand = rng(seed);
  return canvasTexture(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = sign.color;
    ctx.fillRect(0, 0, w, h);
    for (const y of [0.3, 0.72]) { // rørene bak plasten
      const g = ctx.createLinearGradient(0, (y - 0.25) * h, 0, (y + 0.25) * h);
      g.addColorStop(0, 'rgba(255,240,215,0)');
      g.addColorStop(0.5, 'rgba(255,240,215,0.2)');
      g.addColorStop(1, 'rgba(255,240,215,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    drawIcon(ctx, sign.icon, 92, h / 2 + 8, 34);
    ctx.fillStyle = '#efe6cf';
    ctx.font = `bold 80px ${NARROW}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
    ctx.fillText(sign.name, w / 2 + 30, h / 2 + 4);
    ctx.fillStyle = 'rgba(190,160,90,0.12)'; // gulnet plast
    ctx.fillRect(0, 0, w, h);
    const ends = ctx.createLinearGradient(0, 0, w, 0);
    ends.addColorStop(0, 'rgba(0,0,0,0.45)');
    ends.addColorStop(0.1, 'rgba(0,0,0,0)');
    ends.addColorStop(0.9, 'rgba(0,0,0,0)');
    ends.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = ends;
    ctx.fillRect(0, 0, w, h);
    const bottom = ctx.createLinearGradient(0, h * 0.7, 0, h);
    bottom.addColorStop(0, 'rgba(30,20,10,0)');
    bottom.addColorStop(1, 'rgba(30,20,10,0.35)');
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, rand, 45, [24, h * 0.8, w - 48, h * 0.16], 'rgba(15,10,6,0.6)', 2.4); // døde fluer
    speckle(ctx, rand, 25, [0, 0, w, h], 'rgba(40,30,20,0.12)', 5);
    if (dim) { // ett rør er dødt: den ene enden står nesten mørk
      const g = ctx.createLinearGradient(w * 0.55, 0, w * 0.75, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  });
}

/** Diskfronten: laminat i en falmet utgave av kioskens farge med skjøter, en stripe øverst, skrubbmerker og sparkeplate i stål. */
export function counterTexture(sign, seed) {
  const rand = rng(seed);
  return canvasTexture(768, 256, (ctx, w, h) => {
    ctx.fillStyle = mix(sign.color, '#a69c8a', 0.5);
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, rand, 400, [0, 0, w, h], 'rgba(0,0,0,0.025)', 4); // flekkete laminat
    ctx.fillStyle = '#b9bcba';
    ctx.fillRect(0, 0, w, 8);
    ctx.fillStyle = mix(sign.color, '#7a7266', 0.25);
    ctx.fillRect(0, 22, w, 12);
    for (let k = 1; k < 4; k++) { // skjøtene mellom platene, med avslått kant
      const x = Math.round((k * w) / 4);
      ctx.fillStyle = 'rgba(20,16,10,0.45)';
      ctx.fillRect(x - 1, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 1, 0, 1, h);
      speckle(ctx, rand, 4, [x - 4, h * 0.3, 8, h * 0.5], 'rgba(235,228,210,0.7)', 2);
    }
    scuffs(ctx, rand, 50, [0, h * 0.5, w, h * 0.32], 'rgba(25,20,15,0.22)');
    const g = ctx.createLinearGradient(0, h * 0.4, 0, h);
    g.addColorStop(0, 'rgba(40,30,20,0)');
    g.addColorStop(1, 'rgba(40,30,20,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const kick = ctx.createLinearGradient(0, h - 40, 0, h); // sparkeplaten
    kick.addColorStop(0, '#a6aaa9');
    kick.addColorStop(1, '#7c807f');
    ctx.fillStyle = kick;
    ctx.fillRect(0, h - 40, w, 40);
    scuffs(ctx, rand, 40, [0, h - 40, w, 40], 'rgba(20,20,18,0.35)');
  });
}

const MENU = { burger: [['CLASSIC', '4.99'], ['DOUBLE', '6.49'], ['MEAL', '8.29']], pizza: [['SLICE', '2.99'], ['TWO SLICES', '5.49'], ['WHOLE', '14.99']],
  noodles: [['SMALL', '5.49'], ['LARGE', '7.29'], ['SPICY', '7.79']], hotdog: [['REGULAR', '2.49'], ['JUMBO', '3.99'], ['COMBO', '5.99']],
  fries: [['REGULAR', '2.29'], ['LARGE', '3.19'], ['LOADED', '4.99']], tray: [['SOUP', '2.50'], ['HOT MEAL', '4.20'], ['SANDWICH', '2.80']],
  coffee: [['COFFEE', '1.80'], ['TEA', '1.50'], ['MUFFIN', '2.20']] };

/** Menytavla: tre opplyste, falmede bilder med navn og pris på mørk ramme. dead: ruten som har sluknet (−1 = ingen). */
export function menuTexture(sign, seed, dead = -1) {
  const rand = rng(seed);
  return canvasTexture(768, 288, (ctx, w, h) => {
    ctx.fillStyle = '#121214';
    ctx.fillRect(0, 0, w, h);
    (MENU[sign.icon] ?? MENU.burger).forEach(([name, price], k) => {
      const x0 = 14 + k * (w - 14) / 3, pw = (w - 14) / 3 - 14;
      ctx.save();
      round(ctx, x0, 14, pw, 186, 4);
      ctx.clip();
      const g = ctx.createRadialGradient(x0 + pw / 2, 90, 10, x0 + pw / 2, 110, pw * 0.75);
      g.addColorStop(0, '#e9d6b3');
      g.addColorStop(1, '#6d4f34');
      ctx.fillStyle = g;
      ctx.fillRect(x0, 14, pw, 186);
      ctx.filter = 'blur(1px)';
      drawIcon(ctx, sign.icon, x0 + pw / 2, 112, 54 + k * 5);
      ctx.filter = 'none';
      ctx.fillStyle = 'rgba(230,220,200,0.22)'; // falmet av lyset bak
      ctx.fillRect(x0, 14, pw, 186);
      ctx.restore();
      ctx.fillStyle = '#e6dfcc';
      ctx.font = `bold 26px ${NARROW}`;
      ctx.textAlign = 'left';
      ctx.fillText(name, x0 + 6, 236);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#d9c38a';
      ctx.font = `bold 28px ${SANS}`;
      ctx.fillText(price, x0 + pw - 6, 236);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x0, 252, pw, 2);
      if (k === dead) { // lyset bak denne ruten har gått: bildet så vidt synlig
        ctx.fillStyle = 'rgba(14,14,16,0.86)';
        ctx.fillRect(x0 - 2, 12, pw + 4, h - 20);
      }
    });
    speckle(ctx, rand, 30, [0, 0, w, h], 'rgba(0,0,0,0.25)', 3);
    vignette(ctx, w, h, 0.45);
  });
}

/** Kjøleskapsdøra: mørkt glass, lyslist øverst, glisne hyller (det meste er solgt eller aldri fylt på) og dugg nederst. */
export function fridgeTexture(seed) {
  const rand = rng(seed);
  return canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#18222a';
    ctx.fillRect(0, 0, w, h);
    const light = ctx.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, 'rgba(220,235,240,0.45)');
    light.addColorStop(0.5, 'rgba(220,235,240,0.08)');
    light.addColorStop(1, 'rgba(220,235,240,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    const colors = ['#8c3a33', '#4b6e45', '#b98a45', '#3d5a80', '#d8d8d2'];
    for (let row = 0; row < 4; row++) {
      const y = 20 + row * 58;
      ctx.fillStyle = 'rgba(200,215,225,0.4)';
      ctx.fillRect(8, y + 40, w - 16, 3);
      for (let k = 0; k < 6; k++) {
        if (rand() > 0.42) continue;
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        round(ctx, 12 + k * 18, y + 8, 11, 32, 3);
        ctx.fill();
      }
    }
    const fog = ctx.createLinearGradient(0, h * 0.55, 0, h);
    fog.addColorStop(0, 'rgba(190,200,205,0)');
    fog.addColorStop(1, 'rgba(190,200,205,0.3)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, rand, 50, [0, h * 0.6, w, h * 0.4], 'rgba(220,230,235,0.25)', 1.2);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(14, 0, 14, h);
    ctx.fillStyle = '#7d8286';
    ctx.fillRect(w - 13, 90, 5, 70);
  });
}

/** Brusautomaten: stål med falmede etiketter, mørke tuter og et dryppbrett med rist. */
export function sodaTexture(seed) {
  const rand = rng(seed);
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#8f9392');
    g.addColorStop(0.5, '#b3b7b6');
    g.addColorStop(1, '#8a8e8d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ['#8c3a33', '#4b6e45', '#b98a45', '#3d5a80'].forEach((c, k) => {
      ctx.fillStyle = mix(c, '#d8d2c2', 0.3);
      ctx.fillRect(8 + k * 29, 12, 24, 38);
      ctx.fillStyle = 'rgba(240,235,220,0.6)';
      ctx.fillRect(11 + k * 29, 30, 18, 4);
      ctx.fillStyle = '#1f1f1f';
      ctx.fillRect(16 + k * 29, 60, 8, 12);
    });
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(6, 102, w - 12, 14);
    ctx.fillStyle = '#4a4a48';
    for (let x = 8; x < w - 8; x += 5) ctx.fillRect(x, 104, 2, 10);
    streaks(ctx, rand, 10, [0, 74, w, 28], 0.2);
    scuffs(ctx, rand, 10, [0, 0, w, h]);
  });
}

/** Lappen på gitteret eller disken: et A4-ark skrevet med tusj, teip i hjørnene, gulnet og litt skittent. */
export function noteTexture(text, seed) {
  const rand = rng(seed + 7);
  return canvasTexture(128, 180, (ctx, w, h) => {
    ctx.fillStyle = '#e9e4d4';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(160,130,70,0)');
    g.addColorStop(1, 'rgba(160,130,70,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(225,222,200,0.75)'; // teip
    for (const [x, y] of [[4, 2], [w - 30, 3]]) ctx.fillRect(x, y, 26, 10);
    ctx.fillStyle = '#25242a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const words = text.split(' ');
    const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [text];
    ctx.font = `bold ${lines.length > 1 ? 22 : 28}px ${NARROW}`;
    lines.forEach((line, k) => ctx.fillText(line, w / 2 + (rand() - 0.5) * 4, h * 0.42 + (k - (lines.length - 1) / 2) * 30));
    speckle(ctx, rand, 12, [0, 0, w, h], 'rgba(80,60,30,0.15)', 3);
  });
}

/** Blander to farger (#rrggbb): t = 0 gir a, 1 gir b. */
function mix(a, b, t) {
  const p = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(', ')})`;
}
