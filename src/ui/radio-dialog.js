// Interaktiv analog kortbølgeradio (88.0 – 108.0 MHz) i Noclip: skru på frekvenshjulet mellom statisk sus
// for å fange opp fire skjulte sendinger fra den mystiske byen og Home & Home.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { switchClick } from '../audio/handling.js';
import { createRadioTuner } from '../audio/radio-tuner.js';
import { t } from '../core/i18n.js';

export const RADIO_STATIONS = Object.freeze([
  {
    freq: 91.4, name: 'MERIDIAN WEATHER LOOP', tone: 392, clip: 'radio_914',
    text: '“Good afternoon, Sector 0. Clear skies over North Viaduct, visibility twelve kilometres. Streetlights will illuminate automatically at 18:00. Zero residents are advised to carry an umbrella.”',
  },
  {
    freq: 96.8, name: 'NUMBER STATION 0-4-7', tone: 523.25, clip: 'radio_968',
    text: '“Two-two, roofdeck plaque. Four-zero, tower terminal. Eight-eight, bridge blueprint. Nine-eight, final file. Repeat: two-two… four-zero… eight-eight… nine-eight…”',
  },
  {
    freq: 101.2, name: 'LINE 0 TRANSIT DISPATCH', tone: 440, clip: 'radio_1012',
    text: '“Attention on platform zero. The eastbound calibration train is now departing for Sector 0. Please stand behind the yellow line. All doors are closing. No passengers aboard.”',
  },
  {
    freq: 106.5, name: 'ANCHOR STORE PA CARRIER', tone: 329.63, clip: 'radio_1065', chime: true,
    text: '[Warm two-tone store chime] “Welcome to Home & Home — Furniture, Lighting, Interiors. Saturday showroom hours continue until six. If the store is empty, please wait by the lamps.”',
  },
]);

/** Åpner den interaktive radio-tuneren med live frekvensnål, AM-filter og innspilte stasjonssendinger. */
export function openRadioDialog({ audio = null, initialFreq = 90.0, onClose } = {}) {
  let freq = initialFreq;
  const sound = createRadioTuner(audio, RADIO_STATIONS);
  const stopAudio = () => sound?.stop();

  const freqOut = h('div', { class: 'radio-freq', text: `${freq.toFixed(1)} MHz` });
  const needle = h('div', { class: 'radio-needle' });
  const status = h('div', { class: 'radio-station', text: t('STATIC · TUNE DIAL') });
  const transcript = h('p', { class: 'radio-text', text: t('…hiss… faint carrier hum between frequencies…') });

  const render = () => {
    freq = Math.round(Math.max(88, Math.min(108, freq)) * 10) / 10;
    freqOut.textContent = `${freq.toFixed(1)} MHz`;
    needle.style.left = `${((freq - 88) / 20) * 100}%`;
    slider.value = String(freq);
    let best = null, bestDist = Infinity;
    for (const st of RADIO_STATIONS) {
      const d = Math.abs(freq - st.freq);
      if (d < bestDist) [best, bestDist] = [st, d];
    }
    const clarity = best ? Math.max(0, 1 - bestDist / 0.65) : 0;
    sound?.update(clarity, best);
    if (clarity >= 0.72) {
      status.textContent = `● ${t('LOCKED')} · ${best.name}`;
      status.classList.add('locked');
      transcript.textContent = best.text;
    } else if (clarity >= 0.25) {
      status.textContent = `◐ ${t('WEAK SIGNAL…')}`;
      status.classList.remove('locked');
      transcript.textContent = t('…crackling voice breaking through static — tune slightly closer…');
    } else {
      status.textContent = `○ ${t('STATIC · TUNE DIAL')} (88.0 – 108.0 MHz)`;
      status.classList.remove('locked');
      transcript.textContent = t('…hiss… empty band…');
    }
  };

  const step = (delta) => {
    freq += delta;
    if (audio?.ctx) switchClick(audio, false);
    render();
  };
  const slider = h('input', {
    type: 'range', min: '88.0', max: '108.0', step: '0.1', value: String(freq), class: 'radio-slider',
    'aria-label': 'Radio frequency',
    oninput: (e) => { freq = Number(e.target.value); render(); },
  });
  const ticks = RADIO_STATIONS.map((s) => h('span', { class: 'radio-mark', style: `left:${((s.freq - 88) / 20) * 100}%` }));
  const body = h('div', { class: 'radio-shell' },
    h('div', { class: 'radio-top' }, freqOut, status),
    h('div', { class: 'radio-scale' }, ...ticks, needle),
    h('div', { class: 'radio-controls' },
      h('button', { type: 'button', class: 'btn', text: '− 0.2', onclick: () => step(-0.2) }),
      slider,
      h('button', { type: 'button', class: 'btn', text: '+ 0.2', onclick: () => step(0.2) })),
    transcript);

  render();
  return openModal({
    title: t('Shortwave Radio'),
    body,
    className: 'radio-modal',
    onClose: () => { stopAudio?.(); onClose?.(); },
    actions: [{ label: t('Switch off'), primary: true }],
  });
}
