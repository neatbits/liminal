// CRT-skjermoverlegg for billettautomaten (`cardmachine`, models/ticket_machine.glb):
// tegner en glødende retro-CRT-skjerm rett inne i skjermrammen med tekst tilpasset nivået,
// og støtter live statusoppdatering under utskrift og henting av billett (view3d/noclip-moments.js).
import * as THREE from 'three';

const SCREEN_W = 0.372; // m i uskalért modellrom
const SCREEN_H = 0.256;
const SCREEN_POS = [0, 1.282, 0.1485]; // 4 mm foran skjermflaten (ingen z-fighting)
const SCREEN_TILT = -0.054; // -3,1° bakover, matcher skjermens helling i ticket_machine.glb

/** Velger nivårelevant CRT-tekst og fosforfarge basert på nivå, tema og eventuell interaksjonsrolle. */
function screenSpec(level, obj) {
  const depth = obj?.moment?.depth;
  if (depth === 3 || level?.scene === 'city-metro') {
    return {
      fg: '#7cf5a8', dim: '#36995d', bg: '#07170e',
      head: 'LINE 0 · METRO TICKETING',
      lines: ['MERIDIAN CENTRAL — ZONE 0', 'FARE: ONE WAY · $2.50', 'TRAIN: STANDING AT PLATFORM'],
      foot: '> PRESS [E] TO PRINT TICKET',
    };
  }
  if (depth === 4 || level?.scene === 'carwash') {
    return {
      fg: '#7ee8f5', dim: '#348996', bg: '#07151a',
      head: 'AUTO-WASH TERMINAL v2.1',
      lines: ['PROGRAM 4 · FULL CYCLE', 'BRUSHES: STANDBY', 'RECEIPT PAPER: LOW'],
      foot: '> PRESS [E] TO START WASH',
    };
  }
  if (depth === 49 || level?.theme === 'garage') {
    return {
      fg: '#f7c56b', dim: '#9e742e', bg: '#181207',
      head: 'LOT 49 · PARKING METER',
      lines: ['SAT 1991-09-01 · 15:00', 'RATE: VALID INDEFINITELY', 'BARRIER: OPEN'],
      foot: '> PRESS [E] FOR TICKET',
    };
  }
  if (level?.flight && level?.theme !== 'subway') {
    return {
      fg: '#f5c76e', dim: '#947230', bg: '#171208',
      head: 'MERIDIAN TRANSIT KIOSK',
      lines: ['SECTOR OVERPASS · LINE 0', 'SERVICE: SUSPENDED', 'LAST CAR: 00:00'],
      foot: '> INSERT EXACT CHANGE',
    };
  }
  if (level?.theme === 'subway') {
    return {
      fg: '#7cf5a8', dim: '#36995d', bg: '#07170e',
      head: 'TRANSIT AUTHORITY · KIOSK',
      lines: ['ZONE 0 · SINGLE RIDE', 'PLATFORM: ALL LINES', 'STATUS: ONLINE'],
      foot: '> SELECT FARE · [E]',
    };
  }
  const name = (level?.name || 'STATION TERMINAL').toUpperCase().slice(0, 26);
  return {
    fg: '#7cf5a8', dim: '#36995d', bg: '#07170e',
    head: 'MERIDIAN TICKET SYSTEM',
    lines: [name, 'SYSTEM READY · 1984', 'EXACT CHANGE ONLY'],
    foot: '> PRESS [E] TO USE',
  };
}

function drawCrt(canvas, spec, statusText = null) {
  const g = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  g.fillStyle = spec.bg;
  g.fillRect(0, 0, w, h);

  // Myk fosforglød fra midten.
  const rad = g.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, w * 0.65);
  rad.addColorStop(0, `${spec.fg}22`);
  rad.addColorStop(1, 'rgba(0,0,0,0.52)');
  g.fillStyle = rad;
  g.fillRect(0, 0, w, h);

  // Topplinje i invertert fosfor.
  g.fillStyle = spec.fg;
  g.fillRect(16, 16, w - 32, 34);
  g.fillStyle = spec.bg;
  g.font = '700 18px ui-monospace, Consolas, "Courier New", monospace';
  g.textBaseline = 'middle';
  g.fillText(spec.head, 26, 34);

  // Hovedlinjer.
  g.fillStyle = spec.fg;
  g.font = '600 17px ui-monospace, Consolas, "Courier New", monospace';
  spec.lines.forEach((line, i) => g.fillText(line, 24, 82 + i * 32));

  // Skillelinje + bunnprompt / live status.
  g.fillStyle = spec.dim;
  g.fillRect(18, h - 62, w - 36, 2);
  g.fillStyle = statusText ? '#fff3c4' : spec.fg;
  g.font = '700 18px ui-monospace, Consolas, "Courier New", monospace';
  g.fillText(statusText ?? spec.foot, 24, h - 34);

  // Subtile CRT-skannelinjer og indre rammeskygge.
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
  g.strokeStyle = 'rgba(0,0,0,0.65)';
  g.lineWidth = 10;
  g.strokeRect(0, 0, w, h);
}

/** Fester CRT-skjermen på et ferdigbygd `cardmachine`-objekt i world/objects.js. */
export function addTicketScreen(item, level, obj, owned) {
  if (typeof document === 'undefined') return;
  const spec = screenSpec(level, obj);
  const canvas = Object.assign(document.createElement('canvas'), { width: 384, height: 264 });
  drawCrt(canvas, spec);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(SCREEN_W, SCREEN_H);
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ticketCrtScreen';
  mesh.position.set(...SCREEN_POS);
  mesh.rotation.x = SCREEN_TILT;
  item.add(mesh);
  owned.push(geo, mat, tex);
  item.userData.setTicketStatus = (statusText) => {
    drawCrt(canvas, spec, statusText);
    tex.needsUpdate = true;
  };
}
