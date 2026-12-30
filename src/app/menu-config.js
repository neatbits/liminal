// Innholdet i toppmenyene.
import { newRoom, openExamples, openMine, save, share, exportFile, importFile, generateInto, playGame, playRun, playPoolDay, playArchive, openShared } from './actions.js';
import { toast } from '../ui/toast.js';
import { helpDialog } from '../ui/dialogs.js';
import { openSettings } from './view-settings.js';
import { openModal } from '../ui/modal.js';
import { h } from '../ui/dom.js';
import { feedbackDialog } from '../ui/feedback.js';
import { desktop, startMenu } from './start-menu.js';
import { addStorey, removeCurrentStorey } from './storey-actions.js';
import { photosensitivityWarning } from '../ui/photosensitivity.js';
import { achievementsDialog } from '../ui/achievements-dialog.js';
import { loadRuns } from '../core/storage.js';
import { t } from '../core/i18n.js';

function about() {
  openModal({
    title: t('About Liminal'),
    body: h(
      'div',
      {},
      h('p', { text: t("Draw rooms that don't exist in the 2D plan, watch them take shape in 3D – and walk through them.") }),
      h('p', {
        text: t('All textures, lights and sounds are generated procedurally as you build. Rooms are stored locally on your device and can be shared as a link.'),
      }),
      h('p', {}, h('a', { href: '../about/', target: '_blank', rel: 'noopener', text: t('Privacy, credits and licences →') })),
      h('p', {}, h('a', { href: '../about/#changelog', target: '_blank', rel: 'noopener', text: t("What's new →") })),
      h('p', {}, `${t('Questions or ideas?')} `, h('a', { href: 'mailto:hello@liminalsimulator.com', text: 'hello@liminalsimulator.com' })),
    ),
    actions: [{ label: t('Close'), primary: true }],
  });
}

export function menuConfig(app) {
  return [
    {
      label: t('File'),
      items: [
        { label: t('New room …'), action: () => newRoom(app) },
        { label: t('Examples …'), action: () => openExamples(app) },
        { label: t('My rooms …'), action: () => openMine(app) },
        '-',
        { label: t('Save'), shortcut: 'Ctrl+S', action: () => save(app) },
        { label: t('Save as copy'), action: () => save(app, { copy: true }) },
        '-',
        { label: t('Share link …'), action: () => share(app) },
        ...(desktop() ? [{ label: t('Open shared link …'), action: () => openShared(app) }] : []),
        { label: t('Export file'), action: () => exportFile(app) },
        { label: t('Import file …'), action: () => importFile(app) },
        // Programmet (Electron): tilbake til startmenyen, og avslutt.
        ...(desktop() ? ['-', { label: t('Main menu'), action: () => startMenu(app) }, { label: t('Quit'), shortcut: 'Ctrl+Q', action: () => window.liminalDesktop.quit() }] : []),
      ],
    },
    {
      label: t('Edit'),
      items: [
        { label: t('Undo'), shortcut: 'Ctrl+Z', action: () => app.editor.undo() },
        { label: t('Redo'), shortcut: 'Ctrl+Y', action: () => app.editor.redo() },
        '-',
        { label: t('Fill with lights'), action: () => app.fillLights() },
        { label: t('Remove all lights'), action: () => app.clearLights() },
        { label: t('Generate random room'), action: () => generateInto(app) },
        '-',
        { label: t('Add floor'), action: () => addStorey(app) },
        { label: t('Add floor below'), action: () => addStorey(app, { below: true }) },
        { label: t('Duplicate floor'), action: () => addStorey(app, { copy: true }) },
        { label: t('Remove floor'), action: () => removeCurrentStorey(app) },
      ],
    },
    {
      label: t('View'),
      items: [
        { label: t('2D and 3D'), action: () => app.layout.set('split') },
        { label: t('2D plan only'), action: () => app.layout.set('2d') },
        { label: t('3D only'), action: () => app.layout.set('3d') },
        ...(desktop() ? [
          { label: t('Fullscreen'), shortcut: 'F11', action: () => window.liminalDesktop.toggleFullscreen() },
          { label: t('16:9 window (1920 × 1080)'), action: () => window.liminalDesktop.setWindowSize?.(1920, 1080) },
        ] : []),
        '-',
        { label: t('Fit plan'), shortcut: '0', action: () => app.editor.fit() },
        { label: t('Toggle grid'), action: () => app.setHelper('grid', !app.settings.grid) },
        { label: t('Toggle rulers'), action: () => app.setHelper('rulers', !app.settings.rulers) },
        { label: t('Music on/off'), action: () => app.viewer.toggle('music') },
        '-',
        { label: `${t('Settings')} …`, action: () => openSettings(app) },
      ],
    },
    {
      label: t('Play'),
      items: [
        { label: t('Walk the room'), action: () => app.walk() },
        { label: t('Dream walk (drift)'), action: () => app.walk({ drift: true }) },
        '-',
        { label: 'Noclip …', action: () => playRun(app, 'noclip') }, // hovedspillet
        { label: t('Pool Day'), action: () => playPoolDay(app) },
        {
          label: t('City Archive'),
          action: () => {
            if ((loadRuns().facts?.cityArchive ?? []).length > 0) playArchive(app);
            else toast(t('Locked — find the first municipal record in Noclip to open the archive'), { ms: 4500 });
          },
        },
        '-',
        { label: `${t('Night Shift')} …`, action: () => playRun(app, 'shift') },
        { label: `${t('Spot the wrong')} …`, action: () => playRun(app, 'spot') },
        { label: `${t('The Descent')} …`, action: () => playRun(app, 'descent') },
        { label: `${t('Endless')} …`, action: () => playGame(app, 'tapes') },
        '-',
        { label: `${t('Achievements')} …`, action: () => achievementsDialog({ earned: loadRuns().achievements ?? {} }) },
      ],
    },
    {
      label: t('Help'),
      items: [
        { label: t('Suggestions & feedback …'), action: () => feedbackDialog({ endpoint: '../api/feedback.php', page: 'simulator' }) },
        { label: t('Editor tutorial'), action: () => app.tutorial.start() }, // «Your first room» (ui/tutorial.js)
        { label: t('Keyboard & controller'), shortcut: '?', action: () => helpDialog() },
        { label: t('Photosensitivity warning'), action: () => photosensitivityWarning() }, // ui/photosensitivity.js
        { label: t('About Liminal'), action: about },
      ],
    },
  ];
}
