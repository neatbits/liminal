// Innholdet i toppmenyene.
import { newRoom, openExamples, openMine, save, share, exportFile, importFile, generateInto, playGame, playDaily, playRun, playPoolDay, openShared } from './actions.js';
import { helpDialog } from '../ui/dialogs.js';
import { openSettings } from './view-settings.js';
import { openModal } from '../ui/modal.js';
import { h } from '../ui/dom.js';
import { feedbackDialog } from '../ui/feedback.js';
import { desktop, startMenu } from './start-menu.js';
import { addStorey, removeCurrentStorey } from './storey-actions.js';
import { photosensitivityWarning } from '../ui/photosensitivity.js';

function about() {
  openModal({
    title: 'About Liminal',
    body: h(
      'div',
      {},
      h('p', { text: "Draw rooms that don't exist in the 2D plan, watch them take shape in 3D – and walk through them." }),
      h('p', {
        text: 'All textures, lights and sounds are generated procedurally in the browser. Rooms are stored locally on your device and can be shared as a link.',
      }),
      h('p', {}, h('a', { href: '../about/', target: '_blank', rel: 'noopener', text: 'Privacy, credits and licences →' })),
      h('p', {}, h('a', { href: '../about/#changelog', target: '_blank', rel: 'noopener', text: "What's new →" })),
      h('p', {}, 'Questions or ideas? ', h('a', { href: 'mailto:hello@liminalsimulator.com', text: 'hello@liminalsimulator.com' })),
    ),
    actions: [{ label: 'Close', primary: true }],
  });
}

export function menuConfig(app) {
  return [
    {
      label: 'File',
      items: [
        { label: 'New room …', action: () => newRoom(app) },
        { label: 'Examples …', action: () => openExamples(app) },
        { label: 'My rooms …', action: () => openMine(app) },
        '-',
        { label: 'Save', shortcut: 'Ctrl+S', action: () => save(app) },
        { label: 'Save as copy', action: () => save(app, { copy: true }) },
        '-',
        { label: 'Share link …', action: () => share(app) },
        ...(desktop() ? [{ label: 'Open shared link …', action: () => openShared(app) }] : []),
        { label: 'Export file', action: () => exportFile(app) },
        { label: 'Import file …', action: () => importFile(app) },
        // Programmet (Electron): tilbake til startmenyen, og avslutt.
        ...(desktop() ? ['-', { label: 'Main menu', action: () => startMenu(app) }, { label: 'Quit', shortcut: 'Ctrl+Q', action: () => window.liminalDesktop.quit() }] : []),
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', action: () => app.editor.undo() },
        { label: 'Redo', shortcut: 'Ctrl+Y', action: () => app.editor.redo() },
        '-',
        { label: 'Fill with lights', action: () => app.fillLights() },
        { label: 'Remove all lights', action: () => app.clearLights() },
        { label: 'Generate random room', action: () => generateInto(app) },
        '-',
        { label: 'Add floor', action: () => addStorey(app) },
        { label: 'Add floor below', action: () => addStorey(app, { below: true }) },
        { label: 'Duplicate floor', action: () => addStorey(app, { copy: true }) },
        { label: 'Remove floor', action: () => removeCurrentStorey(app) },
      ],
    },
    {
      label: 'View',
      items: [
        { label: '2D and 3D', action: () => app.layout.set('split') },
        { label: '2D plan only', action: () => app.layout.set('2d') },
        { label: '3D only', action: () => app.layout.set('3d') },
        ...(desktop() ? [{ label: 'Fullscreen', shortcut: 'F11', action: () => window.liminalDesktop.toggleFullscreen() }] : []),
        '-',
        { label: 'Fit plan', shortcut: '0', action: () => app.editor.fit() },
        { label: 'Toggle grid', action: () => app.setHelper('grid', !app.settings.grid) },
        { label: 'Toggle rulers', action: () => app.setHelper('rulers', !app.settings.rulers) },
        { label: 'Settings … (graphics, levels, controls)', action: () => openSettings(app) },
        '-',
        { label: 'Walk the room', action: () => app.walk() },
        { label: 'Dream walk (drift)', action: () => app.walk({ drift: true }) },
        { label: 'Noclip …', action: () => playRun(app, 'noclip') }, // hovedspillet
        { label: 'Tape hunt …', action: () => playGame(app) },
        { label: 'Lights out …', action: () => playGame(app, 'lights') },
        { label: 'Daily level …', action: () => playDaily(app) },
        { label: 'Pool Day', action: () => playPoolDay(app) },
        { label: 'The Descent …', action: () => playRun(app, 'descent') },
        { label: 'Spot the wrong …', action: () => playRun(app, 'spot') },
        { label: 'Night Shift …', action: () => playRun(app, 'shift') },
        { label: 'Music on/off', action: () => app.viewer.toggle('music') },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'Suggestions & feedback …', action: () => feedbackDialog({ endpoint: '../api/feedback.php', page: 'simulator' }) },
        { label: 'Editor tutorial', action: () => app.tutorial.start() }, // «Your first room» (ui/tutorial.js)
        { label: 'Keyboard shortcuts', shortcut: '?', action: () => helpDialog() },
        { label: 'Photosensitivity warning', action: () => photosensitivityWarning() }, // ui/photosensitivity.js
        { label: 'About Liminal', action: about },
      ],
    },
  ];
}
