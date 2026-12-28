// Verktøytilstanden i 2D-skissen: valgt verktøy, form, pensel og verdiene verktøyene maler med.
// Editor arver den (og gir invalidate()); set-metodene kalles fra appen (app/wiring.js).
import { ZONES } from '../core/zones.js';
import { DOOR } from '../core/doors.js';
import { CORNER } from '../core/corners.js';
import { DEFAULT_SLIDE_COLOR } from '../core/slides.js';
import { clampBridgeY, clampBridgeWidth } from '../core/curved-bridge-edit.js';
import { OBJECT_IDS } from '../core/objects.js';
import { toolById } from './tools.js';

export class ToolState {
  constructor() {
    this.tool = toolById('floor');
    this.shape = 'brush';
    this.brush = 1;
    this.pillarDiameter = .5;
    this.zone = { ceiling: 4, depth: 1.5, floor: 1.2, finish: 1, deck: 4 }; // høyden soneverktøyene maler (m)
    this.doorState = DOOR.CLOSED; // dørene dørverktøyet setter inn
    this.cornerKind = CORNER.ANGLED; // skrått eller avrundet (hjørneverktøyet)
    this.slideShape = 'open'; // nye sklier: åpen renne, lukket rør eller bølgesklie (core/slides.js addSlide) …
    this.escalatorDown = false;
    this.slideColor = DEFAULT_SLIDE_COLOR; // … og fargen (SLIDE_COLORS)
    this.bridgeHeight = 4; // høyde for nye buede broer når man ikke starter på en plattform (m)
    this.bridgeWidth = 3; // bredde på nye buede broer (2–5 m)
    this.bridgePillars = true; // slanke støttesøyler under broen
    this.objectId = OBJECT_IDS[0]; // gjenstanden objektverktøyet setter inn
    this.ledColor = 1; // LED-stripens farge (1–8, se core/leds.js)
    this.panelType = 1; // lyspaneltype (1–3, se core/panels.js)
    this.mirrorX = false; // symmetritegning over midtlinjen i X
    this.mirrorZ = false; // symmetritegning over midtlinjen i Z
    this.showBelow = true; // etasjen under som onion-skinning
    this.selection = null; // merket rektangel { x0, z0, x1, z1 }
    this.clipboard = null; // utklipp fra copyRegion()
    this.pasting = false; // lim-inn-modus (viser skygge under pekeren)
    this.selectedObject = -1; // indeks i level.objects for objektinspektøren
  }

  /** Aktivt verktøy; sone- og dørverktøy får høyden/dørtilstanden de skal bruke som `value`. */
  get activeTool() {
    const t = this.tool;
    if (t.id === 'pillar') return { ...t, diameter: this.pillarDiameter };
    if (t.kind === 'zone') return { ...t, value: this.zone[t.layer] };
    if (t.kind === 'door') return { ...t, value: this.doorState };
    if (t.kind === 'corner') return { ...t, value: this.cornerKind };
    if (t.kind === 'object') return { ...t, value: this.objectId };
    if (t.kind === 'slide') return { ...t, value: this.slideShape };
    if (t.kind === 'bridge') return { ...t, y: this.bridgeHeight, width: this.bridgeWidth, pillars: this.bridgePillars };
    if (t.kind === 'led') return { ...t, value: this.ledColor };
    if (t.kind === 'panel') return { ...t, value: this.panelType };
    if (t.escalator) return { ...t, down: this.escalatorDown };
    return t;
  }

  setTool(id) {
    this.tool = toolById(id);
    if (this.tool.kind !== 'select') {
      this.pasting = false;
      this.selectedObject = -1;
    }
    this.invalidate();
  }

  setMirror(axis, on) {
    if (axis === 'x') this.mirrorX = !!on;
    else this.mirrorZ = !!on;
    this.invalidate();
  }

  setShowBelow(on) {
    this.showBelow = !!on;
    this.invalidate();
  }

  setShape(id) {
    this.shape = id;
    this.invalidate();
  }

  setBrush(n) {
    this.brush = Math.max(1, Math.min(9, n));
    this.invalidate();
  }

  setZoneValue(layer, metres) {
    this.zone[layer] = ZONES[layer].clamp(metres);
    this.invalidate();
  }

  setSlideShape(shape) {
    this.slideShape = shape;
  }

  setSlideColor(color) {
    this.slideColor = color;
  }

  setBridgeHeight(y) {
    this.bridgeHeight = clampBridgeY(y);
    this.invalidate();
  }

  setBridgeWidth(w) {
    this.bridgeWidth = clampBridgeWidth(w);
    this.invalidate();
  }

  setBridgePillars(on) {
    this.bridgePillars = !!on;
    this.invalidate();
  }

  setDoorState(state) {
    this.doorState = state;
  }

  setObjectId(id) {
    this.objectId = id;
  }

  setCornerKind(kind) {
    this.cornerKind = kind;
  }

  setLedColor(color) {
    this.ledColor = color;
  }

  setPanelType(type) {
    this.panelType = type;
  }
}
