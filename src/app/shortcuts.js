// Hurtigtaster for editoren og appen.
import { TOOLS, SHAPES } from '../editor/tools.js';
import { helpDialog } from '../ui/dialogs.js';
import { isTyping } from '../ui/dom.js';
import { save } from './actions.js';
import { goStorey } from './storey-actions.js';

export function bindShortcuts(app) {
  window.addEventListener('keydown', (e) => {
    if (isTyping(e) || document.querySelector('.modal-backdrop')) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    if (mod) {
      if (key === 'z' && !e.shiftKey) app.editor.undo();
      else if (key === 'y' || (key === 'z' && e.shiftKey)) app.editor.redo();
      else if (key === 's') save(app);
      else if (key === 'c' && app.viewer.mode !== 'walk' && app.editor.selection) app.copySelection();
      else if (key === 'v' && app.viewer.mode !== 'walk' && app.editor.clipboard) app.startPaste();
      else if (key === 'enter' && app.viewer.mode !== 'walk') app.walk({ fromView: true });
      else return;
      e.preventDefault();
      return;
    }
    if (e.altKey) return;

    if (e.code === 'Space') {
      app.editor.spaceDown = true;
      if (e.target === document.body) e.preventDefault();
      return;
    }
    // Bokstavtaster (verktøy C/D, former B/R/F) gjelder ikke når man går – D er å gå til høyre.
    const walking = app.viewer.mode === 'walk';
    if (walking && /^[1-8]$/.test(e.key) && app.viewer.walk.lift?.choose(Number(e.key) - 1)) return; // etasjen inne i en heis
    if (!walking && app.editor.pasting) {
      if (key === 'r') return (e.preventDefault(), app.rotateClipboard());
      if (key === 'h') return (e.preventDefault(), app.flipClipboard('x'));
      if (key === 'v') return (e.preventDefault(), app.flipClipboard('z'));
    }
    if (!walking && e.key === 'Escape' && (app.editor.pasting || app.editor.selection || app.editor.selectedObject >= 0)) {
      e.preventDefault();
      return app.editor.cancelSelection();
    }
    if (!walking && (e.key === 'Delete' || e.key === 'Backspace') && (app.editor.selection || app.editor.selectedObject >= 0)) {
      e.preventDefault();
      return app.deleteSelection();
    }
    const tool = TOOLS.find((t) => t.key.toLowerCase() === key);
    if (tool && !(walking && /[a-z]/i.test(tool.key))) return app.setTool(tool.id);
    if ((e.key === 'PageUp' || e.key === 'PageDown') && !walking) {
      e.preventDefault();
      return goStorey(app, app.editor.storey + (e.key === 'PageUp' ? 1 : -1));
    }
    const shape = SHAPES.find((s) => s.key.toLowerCase() === key);
    if (shape && !walking) return app.setShape(shape.id);
    if (e.key === '[') return app.setBrush(app.editor.brush - 1);
    if (e.key === ']') return app.setBrush(app.editor.brush + 1);
    if (e.key === '0') return app.editor.fit();
    if (e.key === '?') return helpDialog();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') app.editor.spaceDown = false;
  });
  window.addEventListener('blur', () => (app.editor.spaceDown = false));
}
