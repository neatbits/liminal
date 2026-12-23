import { describe, expect, it, vi } from 'vitest';
import { Music, TRACKS } from '../src/audio/music.js';

describe('generativ musikk av og på', () => {
  it('har alle modale klangfamilier tilgjengelig uten MP3-filer', () => {
    expect(TRACKS.length).toBeGreaterThanOrEqual(8);
  });

  it('synkroniserer av/på og volum med AudioEngine', () => {
    const audio = { setMusic: vi.fn() };
    const m = new Music(audio);
    m.setVolume(0.6);
    expect(audio.setMusic).toHaveBeenLastCalledWith(false, 0.6, null);

    m.setOn(true);
    expect(m.on).toBe(true);
    expect(m.title).toBe('Auto');
    expect(audio.setMusic).toHaveBeenLastCalledWith(true, 0.6, null);

    // Samme valg to ganger gjør ingenting.
    audio.setMusic.mockClear();
    m.setOn(true);
    expect(audio.setMusic).not.toHaveBeenCalled();

    m.setOn(false);
    expect(m.on).toBe(false);
    expect(audio.setMusic).toHaveBeenLastCalledWith(false, 0.6, null);
  });

  it('nextTrack slår på musikken og blar videre gjennom de modale klangfargene', () => {
    const audio = { setMusic: vi.fn() };
    const m = new Music(audio);
    expect(m.nextTrack()).toBe('Auto');
    expect(m.on).toBe(true);
    const first = m.nextTrack();
    expect(first).toBe(TRACKS[0].title);
    expect(audio.setMusic).toHaveBeenLastCalledWith(true, 0.8, TRACKS[0].id);
    m.setOn(false);
    expect(m.overrideFamily).toBeNull();
  });
});
