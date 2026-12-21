// Egen etikett på hermetikkboksen (canned_food, model.json `art: "tin"`): kilden har en ekte vares etikett med merkenavn
// (CLAUDE.md: andres varemerker males om). Boksen i brevene er fersken, så etiketten er fersken: halve fersken i lett sirup,
// uten merke. Kildens etikett ligger to ganger rundt boksen og er transponert i teksturen (rundt = bildets y, opp = bildets
// venstre): designet tegnes liggende (bredde = rundt, høyde = boksens høyde), transponeres (rotate 90 + flop) og snus.
import sharp from 'sharp';

const LABEL = 'Sweet_Peas_and_Carrots_Product_Label';

function half(x) {
  return `<g transform="translate(${x} 300)">
    <ellipse cx="0" cy="0" rx="78" ry="70" fill="#f3a046"/>
    <ellipse cx="-10" cy="-8" rx="62" ry="54" fill="#f8bd62"/>
    <ellipse cx="6" cy="6" rx="24" ry="20" fill="#b4542a"/>
    <ellipse cx="2" cy="2" rx="13" ry="10" fill="#8a3a1c"/>
    <path d="M-60 -30 q30 -40 80 -30" fill="none" stroke="#fff3d2" stroke-width="7" opacity=".55"/></g>`;
}

/** Én etikett (halve omkretsen): 512 × 512 før den legges to ganger og transponeres. */
function face(x0) {
  return `<g transform="translate(${x0} 0)">
    <rect width="512" height="512" fill="#f4ead2"/>
    <rect y="0" width="512" height="44" fill="#b8432a"/><rect y="468" width="512" height="44" fill="#b8432a"/>
    <rect y="44" width="512" height="8" fill="#e8b64c"/><rect y="460" width="512" height="8" fill="#e8b64c"/>
    <text x="256" y="128" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="82" fill="#8a3a1c" letter-spacing="4">PEACHES</text>
    <text x="256" y="172" text-anchor="middle" font-family="sans-serif" font-size="25" fill="#6d5a3c" letter-spacing="6">HALVES IN LIGHT SYRUP</text>
    ${half(170)}${half(330)}
    <path d="M300 214 q40 -40 92 -12 q-38 30 -92 12z" fill="#5f8a3a"/>
    <text x="256" y="430" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#6d5a3c">NET WT 15 OZ (425 g)</text>
    <text x="256" y="31" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#f4ead2" letter-spacing="8">PACKED IN SEASON</text>
  </g>`;
}

/** Baksiden av etiketten: næringsinnhold og strekkode, uten navn. */
function back(x0) {
  let bars = '';
  for (let i = 0, x = 330; i < 34; i++) { const w = 2 + ((i * 7) % 4); bars += `<rect x="${x}" y="300" width="${w}" height="90" fill="#222"/>`; x += w + 3; }
  return `<g transform="translate(${x0} 0)">
    <rect width="512" height="512" fill="#f4ead2"/>
    <rect y="0" width="512" height="44" fill="#b8432a"/><rect y="468" width="512" height="44" fill="#b8432a"/>
    <rect x="40" y="90" width="230" height="300" fill="#fffaf0" stroke="#222" stroke-width="3"/>
    <text x="54" y="128" font-family="sans-serif" font-weight="bold" font-size="26" fill="#222">Nutrition Facts</text>
    ${[160, 190, 220, 250, 280, 310, 340, 370].map((y, i) => `<rect x="54" y="${y}" width="${150 - (i * 23) % 70}" height="9" fill="#555"/><rect x="230" y="${y}" width="24" height="9" fill="#555"/>`).join('')}
    ${bars}<rect x="320" y="86" width="150" height="170" fill="none"/>
    ${[110, 140, 170, 200].map((y, i) => `<rect x="320" y="${y}" width="${150 - i * 22}" height="10" fill="#7a6a50"/>`).join('')}
  </g>`;
}

export async function tinArt(doc) {
  const design = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512">${face(0)}${back(512)}</svg>`;
  const transposed = await sharp(Buffer.from(design)).rotate(90).flop().png().toBuffer();
  const image = await sharp(transposed).rotate(180).resize(512, 1024).png().toBuffer(); // ellers står etiketten opp ned på boksen
  const material = doc.getRoot().listMaterials().find((m) => m.getName() === LABEL);
  if (!material?.getBaseColorTexture()) throw new Error('canned_food: fant ikke etiketten');
  material.getBaseColorTexture().setImage(image).setMimeType('image/png');
}
