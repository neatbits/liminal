// Verktøyfanen i sidepanelet: verktøy, form, penselstørrelse, høyden soneverktøyene
// (tak, dybde, gulv) maler, tilstanden dørverktøyet setter inn og formen på nye sklier. Nære verktøy
// deler én knapp (TOOL_FAMILIES), med typen i en rad under. Tekstene ligger i tool-info.js.
import { TOOLS, SHAPES } from '../editor/tools.js';
import { h } from './dom.js';
import { unitInput } from './fields.js';
import { SWATCH, HINT, HINTS, ZONE, DOOR_STATES, SLIDE_SHAPES, SLIDE_COLOR_CHOICES, BRIDGE_WIDTHS, BRIDGE_PILLARS, TOOL_GROUPS, TOOL_FAMILIES, familyOf, CORNER_KINDS, ESCALATOR_DIRECTIONS, PANEL_TYPE_CHOICES } from './tool-info.js';
import { BRIDGE_EDIT } from '../core/curved-bridge-edit.js';
import { LED_NAMES } from '../core/leds.js';
import { objectPicker } from './object-picker.js';
import { createSymmetryBar, createSelectionPanel } from './object-inspector.js';
import { PILLAR_DIAMETERS } from '../core/pillars.js';
import { FINISHES } from '../core/finishes.js';
import { t } from '../core/i18n.js';

const toolOf = (id) => TOOLS.find((t) => t.id === id);

/** Knapperad med ett valg: [[verdi, tekst, tittel?], …]. select(verdi) markerer valget. */
function choices(options, pick) {
  const buttons = options.map(([value, text, title]) => [value, h('button', { type: 'button', text: t(text), title: title ? t(title) : undefined, onclick: () => pick(value) })]);
  const row = h('div', { class: 'segmented', hidden: true }, buttons.map(([, b]) => b));
  return { row, select: (v) => buttons.forEach(([value, b]) => b.classList.toggle('active', value === v)) };
}

export class ToolPanel {
  /** @param a handlinger: tool(id), shape(id), brush(delta), zoneValue(layer, metres), doorState(state), slideShape('open' | 'tube' | 'wave'), slideColor(name), objectId(id), ledColor(index), panelType(index) */
  constructor(a) {
    // Siste type som ble brukt i hver familie: knappen velger den igjen.
    this.last = Object.fromEntries(Object.entries(TOOL_FAMILIES).map(([f, { tools }]) => [f, tools[0][0]]));
    const button = (id, label, title, onclick) =>
      h('button', { type: 'button', class: 'tool', title, onclick }, h('kbd'), h('span', { class: 'swatch', dataset: { tool: id } }), h('span', { text: t(label) }));
    const ids = [...TOOL_GROUPS.flatMap(([, list]) => list), ...TOOLS.map((item) => item.id).filter((id) => !familyOf(id))];
    this.toolButtons = new Map([...new Set(ids)].map((id) => {
      const family = TOOL_FAMILIES[id];
      if (!family) return [id, button(id, toolOf(id).label, `${t(toolOf(id).label)} (${toolOf(id).key})`, () => a.tool(id))];
      const keys = family.tools.map(([item]) => toolOf(item).key).join(', ');
      return [id, button(id, family.label, `${t(family.label)} (${keys})`, () => a.tool(this.last[id]))];
    }));
    // Typen i familien: én rad per familie, synlig når et av verktøyene er valgt.
    this.variants = Object.fromEntries(Object.entries(TOOL_FAMILIES).map(([f, { label, tools }]) => {
      const c = choices(tools.map(([id, text]) => [id, text, `${t(toolOf(id).label)} (${toolOf(id).key})`]), (id) => a.tool(id));
      c.row.classList.add('variant-row');
      c.row.setAttribute('role', 'group');
      c.row.setAttribute('aria-label', t(label));
      return [f, c];
    }));
    this.shapeButtons = new Map(
      SHAPES.map((s) => [s.id, h('button', { type: 'button', title: `${t(s.label)} (${s.key})`, text: t(s.label), onclick: () => a.shape(s.id) })]),
    );
    this.brushLabel = h('span');
    this.layer = null;
    this.zoneLabel = h('span');
    this.zoneInput = unitInput('m', { step: 0.1, onchange: (e) => a.zoneValue(this.layer, +e.target.value) });
    this.zoneRow = h('div', { class: 'brush-row zone-row', hidden: true }, this.zoneLabel, this.zoneInput);
    this.finish = h('select', { 'aria-label': t('Floor finish'), onchange: e => a.zoneValue('finish', +e.target.value) },
      FINISHES.map(f => h('option', { value: f.value, text: t(f.label) })));
    this.finishRow = h('label', { class: 'brush-row', hidden: true }, h('span', { text: t('Finish') }), this.finish);
    this.door = choices(DOOR_STATES, (state) => a.doorState(state));
    this.corner = choices(CORNER_KINDS, (kind) => a.cornerKind(kind));
    this.pillar = choices(PILLAR_DIAMETERS.map(d => [d, `${d} m`]), d => a.pillarDiameter(d));
    this.pillar.row.setAttribute('aria-label', t('Pillar diameter'));
    this.pillar.row.setAttribute('role','group');
    this.slide = choices(SLIDE_SHAPES, (shape) => a.slideShape(shape));
    this.slideColor = choices(SLIDE_COLOR_CHOICES, (color) => a.slideColor(color));
    this.bridgeHeight = unitInput('m', { min: BRIDGE_EDIT.MIN_Y, max: BRIDGE_EDIT.MAX_Y, step: 0.1, onchange: (e) => a.bridgeHeight(+e.target.value) });
    this.bridgeHeightRow = h('div', { class: 'brush-row zone-row', hidden: true }, h('span', { text: t('Bridge height') }), this.bridgeHeight);
    this.bridgeWidth = choices(BRIDGE_WIDTHS, (w) => a.bridgeWidth(w));
    this.bridgePillars = choices(BRIDGE_PILLARS, (on) => a.bridgePillars(on));
    this.escalator = choices(ESCALATOR_DIRECTIONS, (down) => a.escalatorDown(down));
    this.escalator.row.setAttribute('aria-label', t('Escalator direction'));
    this.escalator.row.setAttribute('role', 'group');
    this.object = objectPicker((id) => a.objectId(id));
    this.symmetry = createSymmetryBar(a);
    this.selection = createSelectionPanel(a);
    this.ledSelect = h('select', { 'aria-label': t('LED color'), onchange: (e) => a.ledColor(+e.target.value) },
      LED_NAMES.slice(1).map((name, i) => h('option', { value: i + 1, text: t(name) })));
    this.ledRow = h('label', { class: 'brush-row', hidden: true }, h('span', { text: t('Color') }), this.ledSelect);
    this.panelTypeSelect = h('select', { 'aria-label': t('Panel type'), onchange: (e) => a.panelType(+e.target.value) },
      PANEL_TYPE_CHOICES.map(([v, label]) => h('option', { value: v, text: t(label) })));
    this.panelRow = h('label', { class: 'brush-row', hidden: true }, h('span', { text: t('Type') }), this.panelTypeSelect);
    this.shapeRow = h('div', { class: 'segmented' }, [...this.shapeButtons.values()]);
    this.brushRow = h(
      'div',
      { class: 'brush-row' },
      h('span', { text: t('Brush size') }),
      h(
        'div',
        { class: 'stepper', title: `${t('Brush size')} ([ / ])` },
        h('button', { type: 'button', text: '−', onclick: () => a.brush(-1) }),
        this.brushLabel,
        h('button', { type: 'button', text: '+', onclick: () => a.brush(1) }),
      ),
    );
    this.hint = h('p', { class: 'side-hint', text: t(HINT) });
    this.el = h(
      'div',
      { class: 'tool-panel' },
      ...this._groups(),
      h('div', { class: 'tool-options' }, ...Object.values(this.variants).map((v) => v.row), this.shapeRow, this.brushRow, this.symmetry.row, this.selection.selRow, this.selection.objRow, this.zoneRow, this.finishRow, this.door.row, this.corner.row, this.pillar.row, this.slide.row, this.slideColor.row, this.bridgeHeightRow, this.bridgeWidth.row, this.bridgePillars.row, this.escalator.row, this.ledRow, this.panelRow, this.object.row),
      this.hint,
    );
  }

  /** Knappene i grupper med overskrift (TOOL_GROUPS); resten havner i den siste gruppen. */
  _groups() {
    const grouped = new Set(TOOL_GROUPS.flatMap(([, ids]) => ids));
    const rest = [...this.toolButtons.keys()].filter((id) => !grouped.has(id));
    return TOOL_GROUPS.map(([label, ids], i) => {
      const buttons = [...ids, ...(i === TOOL_GROUPS.length - 1 ? rest : [])].map((id) => this.toolButtons.get(id)).filter(Boolean);
      return h('div', { class: 'tool-group' }, h('p', { class: 'tool-group-label', text: t(label) }), h('div', { class: 'tool-grid' }, buttons));
    });
  }

  /** @param s editorens verktøytilstand */
  sync(s) {
    const { tool, shape, brush, zone, doorState, cornerKind, pillarDiameter, slideShape, slideColor, bridgeHeight, bridgeWidth, bridgePillars, objectId, escalatorDown, ledColor, panelType } = s;
    const family = familyOf(tool.id);
    if (family) this.last[family] = tool.id;
    for (const [id, b] of this.toolButtons) {
      b.classList.toggle('active', id === tool.id || id === family);
      b.querySelector('kbd').textContent = toolOf(this.last[id] ?? id).key;
    }
    for (const [f, v] of Object.entries(this.variants)) {
      v.row.hidden = f !== family;
      v.select(tool.id);
    }
    this._swatches();
    for (const [id, b] of this.shapeButtons) b.classList.toggle('active', id === shape);
    this.door.select(doorState);
    this.corner.select(cornerKind);
    this.pillar.select(pillarDiameter);
    this.pillar.row.hidden = tool.id !== 'pillar';
    this.finishRow.hidden = tool.layer !== 'finish';
    this.finish.value = String(zone.finish);
    this.slide.select(slideShape);
    this.slideColor.select(slideColor);
    this.bridgeWidth.select(bridgeWidth);
    this.bridgePillars.select(bridgePillars);
    const bhInput = this.bridgeHeight.firstChild;
    if (document.activeElement !== bhInput) bhInput.value = (bridgeHeight ?? 4).toFixed(1);
    this.escalator.select(escalatorDown);
    this.escalator.row.hidden = !tool.escalator;
    this.object.select(objectId);
    this.brushLabel.textContent = `${brush} m`;
    const { kind } = tool;
    // Dør og gjenstand virker på én rute, trapp, bro og sklie på en dragning: formvalget gjelder ikke dem.
    this.shapeRow.hidden = ['select', 'eyedropper', 'door', 'object', 'stairs', 'slide', 'bridge', 'corner', 'ladder', 'elevator'].includes(kind);
    this.brushRow.hidden = ['select', 'eyedropper', 'door', 'object', 'slide', 'bridge', 'corner', 'ladder', 'elevator'].includes(kind);
    this.symmetry.sync(s);
    this.selection.sync(s);
    this.corner.row.hidden = kind !== 'corner';
    this.object.row.hidden = kind !== 'object';
    this.door.row.hidden = kind !== 'door';
    this.slide.row.hidden = this.slideColor.row.hidden = kind !== 'slide';
    this.bridgeHeightRow.hidden = this.bridgeWidth.row.hidden = this.bridgePillars.row.hidden = kind !== 'bridge';
    this.ledRow.hidden = kind !== 'led';
    if (document.activeElement !== this.ledSelect) this.ledSelect.value = String(ledColor ?? 1);
    this.panelRow.hidden = kind !== 'panel';
    if (document.activeElement !== this.panelTypeSelect) this.panelTypeSelect.value = String(panelType ?? 1);
    const z = tool.kind === 'zone' ? ZONE[tool.layer] : null;
    this.layer = z ? tool.layer : null;
    this.zoneRow.hidden = !z?.label; // Belegg har egen meny i stedet for meterfelt.
    this.hint.textContent = t(z ? z.hint : (HINTS[tool.id] ?? HINTS[tool.kind] ?? HINT));
    if (!z?.label) return;
    const input = this.zoneInput.firstChild;
    this.zoneLabel.textContent = t(z.label);
    Object.assign(input, { min: z.min, max: z.max });
    if (document.activeElement !== input) input.value = zone[tool.layer].toFixed(1);
  }

  syncTheme(theme) {
    this.floorSwatch = theme.plan.floor;
    this._swatches();
  }

  /** Fargeprøvene; en familieknapp viser typen som er valgt i den. */
  _swatches() {
    for (const [id, b] of this.toolButtons) {
      const tool = this.last[id] ?? id;
      b.querySelector('.swatch').style.background = tool === 'floor' ? this.floorSwatch : SWATCH[tool];
    }
  }
}
