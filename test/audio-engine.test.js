import { describe, expect, it, vi } from 'vitest';
import { AudioEngine, CROSSFADE } from '../src/audio/engine.js';

function engine() {
  const audio = new AudioEngine();
  audio.ctx = { currentTime: 10, resume: vi.fn() };
  audio.master = { gain: { setTargetAtTime: vi.fn() } };
  audio.graph = {};
  audio.themeId = 'pool';
  return audio;
}

const gain = (audio) => audio.master.gain.setTargetAtTime.mock.lastCall[0];

describe('lydmotorens volum og avspilling', () => {
  it('volum kan justeres før første brukerhandling uten å starte lyd', () => {
    const audio = new AudioEngine();
    expect(() => audio.setVolume(0.4)).not.toThrow();
    expect(audio.ctx).toBeNull();
    expect(audio.playing).toBe(false);
  });

  it('avslått lyd forblir avslått etter oppdatering av innstillinger', () => {
    const audio = engine();
    audio.start({ id: 'pool' });
    expect(gain(audio)).toBe(0.8);
    audio.setEnabled(false);
    audio.setVolume(0.6);
    expect(gain(audio)).toBe(0);
    audio.setEnabled(true);
    audio.setVolume(0.6);
    expect(gain(audio)).toBe(0);
    audio.start({ id: 'pool' });
    expect(gain(audio)).toBe(0.6);
  });

  it('ut av gåmodus eller på pause: innstillinger starter ikke lyden på nytt', () => {
    const audio = engine();
    audio.start({ id: 'pool' });
    audio.stop();
    audio.setVolume(1);
    expect(gain(audio)).toBe(0);
    expect(audio.playing).toBe(false);
    audio.start({ id: 'pool' });
    expect(gain(audio)).toBe(1);
  });

  it('et nytt tema mens lyden går: det gamle lydbildet tones ut og rives etterpå, det nye tones inn (ikke et kutt)', () => {
    vi.useFakeTimers();
    const audio = engine();
    const node = () => ({ stop: vi.fn(), disconnect: vi.fn() });
    const graph = (fadeIn) => ({ nodes: [node(), node()], out: { gain: { setTargetAtTime: vi.fn() } }, fadeIn });
    const built = [];
    audio._build = (sound, fadeIn) => (built.push(graph(fadeIn)), built.at(-1));
    audio.start({ id: 'pool' });
    const old = (audio.graph = graph(false));
    audio.start({ id: 'office' });
    expect(built.at(-1).fadeIn).toBe(true); // det nye begynner stille
    expect(old.out.gain.setTargetAtTime.mock.lastCall[0]).toBe(0); // det gamle tones ut …
    expect(old.nodes[0].disconnect).not.toHaveBeenCalled(); // … og klinger fortsatt
    vi.advanceTimersByTime((CROSSFADE.OUT + 0.6) * 1000);
    expect(old.nodes.every((n) => n.stop.mock.calls.length && n.disconnect.mock.calls.length)).toBe(true);
    // Uten lyd i gang (første gang, etter pause): ingen overgang, rett til det nye.
    audio.stop();
    audio.start({ id: 'hotel' });
    expect(built.at(-1).fadeIn).toBe(false);
    vi.useRealTimers();
  });

  it('volum under aktiv gange brukes med en gang', () => {
    const audio = engine();
    audio.start({ id: 'pool' });
    audio.setVolume(0.25);
    expect(gain(audio)).toBe(0.25);
  });
});
