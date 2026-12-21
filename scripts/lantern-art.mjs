// Egen etikett på gassboksen under campinglykta (camp_light, model.json `art: "lantern"`): kilden har et produktnavn og små logoer
// (CLAUDE.md: andres varemerker males om). Etiketten (øverst til høyre i teksturen) males gul med vår egen tekst, og logoene på den
// grønne ringen males over. Teksten i kilden er speilet loddrett i teksturen, så vår tegnes og speiles likt.
import sharp from 'sharp';

const MATERIAL = 'Body';
const LABEL = [0.379, 0, 1, 0.321]; // [x0, y0, x1, y1] som andeler av teksturen
const RING = [0.629, 0.857, 1, 0.914]; // den grønne ringen med logoene

function label(w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="#c88f00"/>
    <rect y="${h * 0.06}" width="${w}" height="${h * 0.16}" fill="#e3bc5f"/>
    <rect y="${h * 0.9}" width="${w}" height="${h * 0.05}" fill="#a3261c"/>
    <text x="${w * 0.5}" y="${h * 0.5}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${h * 0.2}" fill="#a3261c" letter-spacing="${h * 0.02}">CAMP GAS</text>
    <text x="${w * 0.5}" y="${h * 0.66}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${h * 0.075}" fill="#5a3a06">BUTANE / PROPANE MIX</text>
    <text x="${w * 0.5}" y="${h * 0.8}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${h * 0.065}" fill="#5a3a06">NET 230 g · KEEP AWAY FROM HEAT</text>
  </svg>`;
}

export async function lanternArt(doc) {
  const texture = doc.getRoot().listMaterials().find((m) => m.getName() === MATERIAL)?.getBaseColorTexture();
  if (!texture) throw new Error('camp_light: fant ikke lyktens tekstur');
  const base = sharp(Buffer.from(texture.getImage()));
  const { width: W, height: H } = await base.metadata();
  const box = ([x0, y0, x1, y1]) => ({ left: Math.round(x0 * W), top: Math.round(y0 * H), width: Math.round((x1 - x0) * W), height: Math.round((y1 - y0) * H) });
  const l = box(LABEL), r = box(RING);
  const art = await sharp(Buffer.from(label(l.width, l.height))).flip().png().toBuffer(); // speilet loddrett: slik står kildens tekst i teksturen
  const ring = await sharp({ create: { width: r.width, height: r.height, channels: 3, background: '#21391f' } }).png().toBuffer();
  texture.setImage(await base.composite([{ input: art, left: l.left, top: l.top }, { input: ring, left: r.left, top: r.top }]).jpeg({ quality: 92 }).toBuffer()).setMimeType('image/jpeg');
}
