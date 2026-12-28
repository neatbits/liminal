// Appens verktøyvalg: endrer verktøytilstanden i editoren (editor/tool-state.js) og holder
// sidepanelet og statuslinjen i synk. Legges på App.prototype i app.js.
export const toolMethods = {
  setTool(id) {
    this.editor.setTool(id);
    this._syncTool();
  },

  setShape(id) {
    this.editor.setShape(id);
    this._syncTool();
  },

  setBrush(n) {
    this.editor.setBrush(n);
    this._syncTool();
  },

  setZoneValue(layer, metres) {
    this.editor.setZoneValue(layer, metres);
    this._syncTool();
  },

  setDoorState(state) {
    this.editor.setDoorState(state);
    this._syncTool();
  },

  setSlideShape(shape) {
    this.editor.setSlideShape(shape);
    this._syncTool();
  },

  setEscalatorDown(down) {
    this.editor.escalatorDown = down;
    this._syncTool();
  },

  setSlideColor(color) {
    this.editor.setSlideColor(color);
    this._syncTool();
  },

  setBridgeHeight(y) {
    this.editor.setBridgeHeight(y);
    this._syncTool();
  },

  setBridgeWidth(w) {
    this.editor.setBridgeWidth(w);
    this._syncTool();
  },

  setBridgePillars(on) {
    this.editor.setBridgePillars(on);
    this._syncTool();
  },

  setLedColor(v) {
    this.editor.setLedColor(v);
    this._syncTool();
  },

  setPanelType(v) {
    this.editor.setPanelType(v);
    this._syncTool();
  },

  setObjectId(id) {
    this.editor.setObjectId(id);
    this._syncTool();
  },

  setCornerKind(kind) {
    this.editor.setCornerKind(kind);
    this._syncTool();
  },

  toggleMirror(axis) {
    this.editor.setMirror(axis, axis === 'x' ? !this.editor.mirrorX : !this.editor.mirrorZ);
    this._syncTool();
  },

  copySelection() {
    if (!this.editor.copySelection()) return false;
    const c = this.editor.clipboard;
    this._toast?.(`Copied ${c.w} × ${c.h} m (Ctrl+V to paste)`);
    this._syncTool();
    return true;
  },

  startPaste() {
    if (!this.editor.startPaste()) return false;
    this._syncTool();
    return true;
  },

  rotateClipboard() {
    if (this.editor.rotateClipboard()) this._syncTool();
  },

  flipClipboard(axis) {
    if (this.editor.flipClipboard(axis)) this._syncTool();
  },

  deleteSelection() {
    if (this.editor.deleteSelection()) this._syncTool();
  },

  updateSelectedObject(patch) {
    this.editor.updateSelectedObject(patch);
    this._syncTool();
  },

  rotateSelectedObject() {
    const o = this.editor.level?.objects?.[this.editor.selectedObject];
    if (o) this.updateSelectedObject({ rot: (o.rot + 1) & 3 });
  },

  applyPick(sample) {
    if (!sample) return;
    if (sample.objectId) {
      this.editor.setObjectId(sample.objectId);
      this.sidebar?.tools.object.remember(sample.objectId);
    }
    if (sample.doorState !== undefined) this.editor.setDoorState(sample.doorState);
    if (sample.ledColor !== undefined) this.editor.setLedColor(sample.ledColor);
    if (sample.panelType !== undefined) this.editor.setPanelType(sample.panelType);
    if (sample.escalatorDown !== undefined) this.editor.escalatorDown = sample.escalatorDown;
    if (sample.pillarDiameter !== undefined) this.editor.pillarDiameter = sample.pillarDiameter;
    if (sample.zone) this.editor.setZoneValue(sample.zone[0], sample.zone[1]);
    this.setTool(sample.tool);
    this._toast?.(`Picked ${sample.label}`);
  },
};
