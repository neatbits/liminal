// Avgangene på tavla på flyplassen (airport_departures, model.json `art: "departures"`): kilden er en svart tavle med bare
// overskriften. Tre stående skjermer (søyler) får hver sin liste med avganger, malt inn i kildens tekstur. Skjermene ligger
// på disse stedene i teksturen (uv målt fra modellen: u følger tavlas bredde, v følger høyden, men nedover i bildet er oppover
// på tavla), så hver søyle tegnes oppreist og speiles loddrett.
// Det meste er vanlige avganger med forsinkelser; nederst i siste søyle står det som ikke helt stemmer.
import sharp from 'sharp';

const MATERIAL = 'Scene_-_Root';
const SCREENS = [ // [x, y, b, h] i en tekstur på 2048 px
  [0, 1237, 397, 661],
  [891, 1350, 395, 659],
  [1288, 1350, 398, 659],
];

const AMBER = '#ffbf3c', WHITE = '#e9eef2', DIM = '#7d8790';
const REMARK = { 'BOARDING': '#5fe07a', 'DELAYED': '#ffd43c', 'CANCELLED': '#ff5a4a', 'GATE CLOSED': '#ff8a3c', 'ON TIME': WHITE,
  'GO TO GATE': '#5fe07a', 'DEPARTED': DIM, 'WAIT': WHITE, 'SEE AGENT': '#ffd43c' };

// [tid, rute, til, gate, merknad]
const FLIGHTS = [
  ['05:40', 'LI 102', 'REYKJAVIK', 'A2', 'DEPARTED'], ['05:55', 'OV 318', 'LISBON', 'C14', 'DEPARTED'],
  ['06:10', 'ZB 771', 'HELSINKI', 'B7', 'GATE CLOSED'], ['06:25', 'LI 204', 'ROTTERDAM', 'A5', 'BOARDING'],
  ['06:30', 'TQ 455', 'TALLINN', 'D3', 'BOARDING'], ['06:45', 'OV 120', 'GDANSK', 'C9', 'DELAYED'],
  ['07:00', 'LI 311', 'BERGEN', 'A1', 'ON TIME'], ['07:05', 'ZB 902', 'VILNIUS', 'B11', 'ON TIME'],
  ['07:20', 'RK 640', 'LYON', 'C2', 'DELAYED'], ['07:35', 'LI 118', 'GOTHENBURG', 'A4', 'ON TIME'],
  ['07:40', 'TQ 233', 'PORTO', 'D8', 'CANCELLED'], ['07:55', 'OV 507', 'AARHUS', 'C5', 'ON TIME'],
  ['08:10', 'ZB 145', 'ZURICH', 'B2', 'DELAYED'], ['08:15', 'LI 420', 'TROMSO', 'A7', 'ON TIME'],
  ['08:30', 'RK 318', 'NANTES', 'C12', 'ON TIME'], ['08:45', 'TQ 919', 'RIGA', 'D1', 'DELAYED'],
  ['09:00', 'LI 501', 'DUBLIN', 'A3', 'ON TIME'],
  ['09:05', 'OV 662', 'MALAGA', 'C7', 'DELAYED'], ['09:20', 'ZB 388', 'VIENNA', 'B5', 'ON TIME'],
  ['09:30', 'LI 233', 'OULU', 'A6', 'DELAYED'], ['09:45', 'RK 104', 'BORDEAUX', 'C1', 'CANCELLED'],
  ['10:00', 'TQ 570', 'KRAKOW', 'D6', 'ON TIME'], ['10:10', 'LI 616', 'STAVANGER', 'A2', 'DELAYED'],
  ['10:25', 'OV 241', 'BILBAO', 'C3', 'DELAYED'], ['10:40', 'ZB 830', 'PRAGUE', 'B9', 'DELAYED'],
  ['10:55', 'LI 707', 'LULEA', 'A8', 'DELAYED'], ['11:05', 'RK 212', 'GENEVA', 'C6', 'DELAYED'],
  ['11:20', 'TQ 348', 'SPLIT', 'D2', 'DELAYED'], ['11:35', 'LI 820', 'KIRKENES', 'A5', 'SEE AGENT'],
  ['11:50', 'OV 909', 'FARO', 'C8', 'DELAYED'], ['12:00', 'ZB 101', 'BRUSSELS', 'B4', 'DELAYED'],
  ['12:15', 'LI 334', 'BODO', 'A3', 'DELAYED'], ['12:20', 'RK 455', 'SEVILLE', 'C4', 'DELAYED'],
  ['12:40', 'TQ 612', 'SOFIA', 'D5', 'DELAYED'], ['12:55', 'LI 909', 'ALTA', 'A6', 'DELAYED'],
  ['13:10', 'OV 377', 'PALMA', 'C10', 'DELAYED'], ['13:25', 'ZB 450', 'MUNICH', 'B1', 'DELAYED'],
  ['13:40', 'LI 121', 'TURKU', 'A2', 'DELAYED'], ['14:00', 'RK 870', 'MARSEILLE', 'C11', 'DELAYED'],
  ['14:15', 'TQ 101', 'ZAGREB', 'D4', 'DELAYED'], ['14:30', 'LI 640', 'HAMMERFEST', 'A9', 'DELAYED'],
  ['14:45', 'OV 228', 'VALENCIA', 'C6', 'DELAYED'], ['15:00', 'ZB 519', 'SALZBURG', 'B8', 'DELAYED'],
  ['15:00', 'LI 715', 'SVALBARD', 'A1', 'DELAYED'], ['15:00', 'TQ 330', 'TIRANA', 'D7', 'DELAYED'],
  ['15:00', 'LI 000', '', 'A0', 'WAIT'], ['15:00', 'LI 000', '', 'A0', 'WAIT'],
  ['15:00', 'LI 000', 'HOME', '—', 'CANCELLED'],
];

const PER = Math.ceil(FLIGHTS.length / SCREENS.length); // rader per søyle
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Én søyle: overskrift med kolonnene, så avgangene. */
function column(rows, w, h, first) {
  const top = 40, step = (h - top - 10) / PER;
  const cols = [10, 70, 142, 286, 322]; // tid, rute, til, gate, merknad (merknaden høyrestilt mot kanten)
  let out = `<rect width="${w}" height="${h}" fill="#05070a"/>`;
  out += `<rect y="0" width="${w}" height="30" fill="#14191f"/>`;
  out += ['Time', 'Flight', first ? 'Destination' : 'To', 'Gate'].map((t, i) =>
    `<text x="${cols[i]}" y="21" font-family="Arial, sans-serif" font-size="15" fill="${DIM}">${t}</text>`).join('');
  out += `<text x="${w - 8}" y="21" text-anchor="end" font-family="Arial, sans-serif" font-size="15" fill="${DIM}">Remarks</text>`;
  rows.forEach(([time, flight, to, gate, remark], k) => {
    const y = top + step * (k + 0.72);
    if (k % 2) out += `<rect y="${top + step * k}" width="${w}" height="${step}" fill="#0b0f14"/>`;
    const text = (x, s, fill, size = 17, anchor = 'start') =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="${size}" fill="${fill}">${esc(s)}</text>`;
    out += text(cols[0], time, AMBER) + text(cols[1], flight, AMBER, 15) + text(cols[2], to, WHITE, 16)
      + text(cols[3], gate, AMBER, 15) + text(w - 8, remark, REMARK[remark] ?? WHITE, 12, 'end');
  });
  return out;
}

export async function departuresArt(doc) {
  const material = doc.getRoot().listMaterials().find((m) => m.getName() === MATERIAL);
  const texture = material?.getBaseColorTexture();
  if (!texture) throw new Error('airport_departures: fant ikke tavlas tekstur');
  const layers = await Promise.all(SCREENS.map(async ([x, y, w, h], i) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${column(FLIGHTS.slice(i * PER, i * PER + PER), w, h, i === 0)}</svg>`;
    const input = await sharp(Buffer.from(svg)).flip().png().toBuffer(); // oppover på tavla er nedover i bildet
    return { input, left: x, top: y };
  }));
  const base = sharp(Buffer.from(texture.getImage())).resize(2048, 2048);
  texture.setImage(await base.composite(layers).png().toBuffer()).setMimeType('image/png');
}
