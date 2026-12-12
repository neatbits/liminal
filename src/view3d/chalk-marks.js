// Krittet (hold R i gåmodus og se rundt): en krittstrek følger midten av blikket (en liten prikk i HUD-en) bortover veggen man ser på
// (world/chalk-marks.js chalkSpot). Hver veggflate man tegner på, får sin egen tavle (chalkBoard): et lerret én rute bredt som henger
// i verdenen man går i (world.group), så tegningen følger med når Noclip flytter områdene og blir der så lenge verdenen finnes – i en
// gang som gjentar seg (world/anomalies.js) ser man sin egen tegning foran seg igjen. Streken går over til naboflaten, og brytes når
// man ser bort eller blir flyttet. Fargen tar lyset der tavlen er (lysfeltet), og lommelykten lyser den opp (withFlash).
// Noclip (view3d/noclip-chalk.js): strøkene sendes til onStroke når R slippes (per tavle: { key, pts }), restore() tegner det man
// tegnet på tidligere turer bleknet, med svaret noen skrev under (core/chalk-trail.js), og allowed() sier om man har krittet.
import * as THREE from 'three';
import { CHALK, chalkSpot, chalkBoard, boardPoint, boardFromKey } from '../world/chalk-marks.js';
import { withFlash } from '../world/flashlight.js';
import { eyeHeight } from './walker.js';
import { HAND } from '../world/props-story.js';

export const STROKE = { PX: 128, WIDTH: 0.024, ALPHA: 0.8, FADE: 0.45 }; // piksler per meter, strekbredde (m), dekning, gamle strøk
const INK = { chalk: '240,238,228', surveyor: '196,58,48', round: '62,62,66' }; // krittet, Surveyorens røde kritt, blyanten

export class ChalkMarks {
  constructor() {
    this.lists = new WeakMap(); // verden → Map(key → tavle)
    this.drawing = false;
    this.last = null; // forrige punkt i strøket: { board, u, v, x, y, z }
    this.records = []; // strøket som tegnes: [{ key, pts: [u, v, …] }] per tavle
    this.onStroke = null; // (records) når R slippes (Noclip lagrer dem)
    this.allowed = () => true; // har man krittet? (Noclip: krittbiten i lageret)
  }

  /** R ned: begynner et strøk. Returnerer false uten kritt. */
  begin() {
    if (!this.allowed()) return false;
    this.drawing = true;
    this.last = null;
    this.records = [];
    return true;
  }

  /** R opp: strøket er ferdig (og sendes til onStroke). */
  end() {
    if (this.drawing && this.records.length) this.onStroke?.(this.records);
    this.drawing = false;
    this.last = null;
    this.records = [];
  }

  /** Hver ramme mens R holdes: streken til punktet man ser på nå. Returnerer punktet, eller null. */
  update(walk, world = walk.world) {
    if (!this.drawing || !world?.group || !walk.level) return null;
    const w = walk.walker;
    const spot = chalkSpot(walk.level, w.x, w.z, eyeHeight(w.floorY, w.low, w.scale), w.yaw, w.pitch);
    if (!spot) return (this.last = null);
    const board = this._board(world, chalkBoard(walk.level, spot));
    const [u, v] = boardPoint(board.spec, spot.x, spot.y, spot.z);
    const last = this.last;
    const jump = last ? Math.hypot(spot.x - last.x, spot.y - last.y, spot.z - last.z) : Infinity;
    if (last && jump <= CHALK.JUMP && last.board.spec.nx === spot.nx && last.board.spec.nz === spot.nz) {
      // Samme veggretning: streken på denne tavlen, og på den forrige også når man har gått over til naboflaten.
      const from = boardPoint(board.spec, last.x, last.y, last.z);
      this._line(board, from, [u, v]);
      if (last.board !== board) {
        const over = boardPoint(last.board.spec, spot.x, spot.y, spot.z);
        this._line(last.board, [last.u, last.v], over);
        this.records.at(-1)?.pts.push(...over);
        this.records.push({ key: board.spec.key, pts: [...from, u, v] });
      } else this.records.at(-1).pts.push(u, v);
    } else {
      this._line(board, [u, v], [u, v]); // et nytt strøk: en prikk
      this.records.push({ key: board.spec.key, pts: [u, v] });
    }
    this.last = { board, u, v, x: spot.x, y: spot.y, z: spot.z };
    return spot;
  }

  /**
   * Det man tegnet før (core/chalk-trail.js strokesFor): strøkene på tavlene sine, de fra tidligere turer bleknet, og svaret (replyFor)
   * med rødt kritt eller blyant. Tavler der veggen ikke finnes lenger, hoppes over.
   */
  restore(world, level, strokes, reply = null) {
    if (!world?.group) return;
    for (const { key, pts, old } of strokes) {
      const spec = boardFromKey(level, key);
      if (!spec) continue;
      const board = this._board(world, spec);
      const alpha = old ? STROKE.FADE : 1;
      if (pts.length === 2) this._line(board, pts, pts, alpha);
      for (let i = 2; i + 1 < pts.length; i += 2) this._line(board, [pts[i - 2], pts[i - 1]], [pts[i], pts[i + 1]], alpha);
    }
    const spec = reply && boardFromKey(level, reply.key);
    if (spec) this._text(this._board(world, spec), reply);
  }

  /** Forhåndstegnet krittmerke fra Ellis på en vegg (gen/ellis-traces.js): tekst, pil og/eller strektelling. */
  drawMark(world, level, mark) {
    if (!world?.group || !mark?.key) return;
    const spec = boardFromKey(level, mark.key);
    if (!spec) return;
    const board = this._board(world, spec);
    const v = Math.min(spec.h - 0.35, 1.48);
    this._text(board, { u: 0.5, v, text: mark.text, hand: 'chalk' });
    if (mark.arrow) {
      const d = mark.arrow > 0 ? 1 : -1;
      const y = v - 0.17;
      const [x0, x1] = [0.5 - 0.24 * d, 0.5 + 0.24 * d];
      this._line(board, [x0, y], [x1, y], 0.85);
      this._line(board, [x1 - 0.08 * d, y + 0.06], [x1, y], 0.85);
      this._line(board, [x1 - 0.08 * d, y - 0.06], [x1, y], 0.85);
    }
    if (mark.tally > 0) {
      const y0 = v - 0.34;
      const n = Math.min(5, mark.tally);
      for (let i = 0; i < Math.min(4, n); i++) this._line(board, [0.34 + i * 0.075, y0], [0.35 + i * 0.075, y0 + 0.13], 0.8);
      if (n >= 5) this._line(board, [0.30, y0 + 0.02], [0.62, y0 + 0.11], 0.8);
    }
  }

  /** Tavlen for flaten (spec: chalkBoard): finnes den i verdenen, ellers en ny (den eldste forsvinner over CHALK.MAX). */
  _board(world, spec) {
    let boards = this.lists.get(world);
    if (!boards) this.lists.set(world, (boards = new Map()));
    const old = boards.get(spec.key);
    if (old) return old;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(spec.w * STROKE.PX), Math.round(spec.h * STROKE.PX)];
    const ctx = canvas.getContext('2d');
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const s = world.field?.sample(spec.x0 + spec.tx * 0.5 + spec.nx * 0.1, spec.y0 + 1.2, spec.z0 + spec.tz * 0.5 + spec.nz * 0.1, spec.nx, 0, spec.nz) ?? [1, 1, 1];
    const material = withFlash(new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.04, depthWrite: false }), [0.92, 0.9, 0.84]);
    material.color.setRGB(Math.min(1.2, s[0] + 0.05), Math.min(1.2, s[1] + 0.05), Math.min(1.2, s[2] + 0.05));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), material);
    mesh.position.set(spec.x0 + spec.tx * spec.w / 2 + spec.nx * CHALK.OUT, spec.y0 + spec.h / 2, spec.z0 + spec.tz * spec.w / 2 + spec.nz * CHALK.OUT);
    mesh.rotation.y = Math.atan2(spec.nx, spec.nz); // lerretets +x er (tx, tz)
    mesh.name = 'chalkBoard';
    world.group.add(mesh);
    const board = { spec, canvas, ctx, map, mesh, seed: boards.size * 977 + 13 };
    boards.set(spec.key, board);
    if (boards.size > CHALK.MAX) {
      const [key, oldest] = boards.entries().next().value;
      boards.delete(key);
      this._remove(oldest);
    }
    return board;
  }

  _px(board, u, v) {
    return [u * STROKE.PX, board.canvas.height - v * STROKE.PX];
  }

  _rand(board) {
    return (board.seed = (board.seed * 16807) % 2147483647) / 2147483647;
  }

  /** En krittstrek fra a til b ([u, v] i meter) på tavlen: noen tynne, litt forskjøvne strøk og hull, som kritt på en ru vegg. */
  _line(board, [u0, v0], [u1, v1], alpha = 1) {
    const { ctx } = board;
    const [[x0, y0], [x1, y1]] = [this._px(board, u0, v0), this._px(board, u1, v1)];
    const width = STROKE.WIDTH * STROKE.PX;
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 3; pass++) {
      const [ox, oy] = [(this._rand(board) - 0.5) * width * 0.5, (this._rand(board) - 0.5) * width * 0.5];
      ctx.strokeStyle = `rgba(${INK.chalk},${alpha * STROKE.ALPHA * (0.5 + this._rand(board) * 0.35)})`;
      ctx.lineWidth = width * (0.45 + this._rand(board) * 0.4);
      ctx.beginPath();
      ctx.moveTo(x0 + ox, y0 + oy);
      ctx.lineTo(x1 + ox + (x1 === x0 && y1 === y0 ? 0.01 : 0), y1 + oy);
      ctx.stroke();
    }
    // Hull der krittet ikke tok.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const n = 2 + Math.round(Math.hypot(x1 - x0, y1 - y0) / 2);
    for (let k = 0; k < n; k++) {
      const t = this._rand(board);
      ctx.fillRect(x0 + (x1 - x0) * t + (this._rand(board) - 0.5) * width, y0 + (y1 - y0) * t + (this._rand(board) - 0.5) * width, 1, 1);
    }
    ctx.restore();
    board.map.needsUpdate = true;
  }

  /** Svaret under en gammel tegning: Surveyorens store bokstaver i rødt kritt, eller den runde håndskriften med blyant. */
  _text(board, { u, v, text, hand }) {
    const { ctx, canvas } = board;
    const [x, y] = this._px(board, u, v);
    const size = (hand === 'surveyor' ? 0.075 : 0.065) * STROKE.PX;
    ctx.save();
    ctx.font = `${hand === 'surveyor' ? 'bold ' : ''}${Math.round(size)}px ${HAND}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(${INK[hand] ?? INK.round},${hand === 'surveyor' ? 0.85 : 0.75})`;
    ctx.fillText(text, Math.min(canvas.width - 4, Math.max(4, x)), y, canvas.width - 8);
    ctx.restore();
    board.map.needsUpdate = true;
  }

  /** Tavlene i verdenen (til tester og sjekker). */
  boards(world) {
    return [...(this.lists.get(world)?.values() ?? [])];
  }

  _remove(board) {
    board.mesh.parent?.remove(board.mesh);
    board.mesh.geometry.dispose();
    board.map.dispose();
    board.mesh.material.dispose();
  }
}
