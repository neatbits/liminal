import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../src/core/i18n.js';
import { PA_PROFILES } from '../src/audio/pa-speaker.js';
import { PA_SUBTITLES, paSubtitle } from '../src/gen/pa-subtitles.js';

describe('PA-høyttaler-undertekster', () => {
  it('dekker alle fem PA-profiler på alle støttede språk', () => {
    const langs = LANGUAGES.map(([code]) => code);
    for (const clip of Object.keys(PA_PROFILES)) {
      expect(PA_SUBTITLES[clip], `mangler undertekst for ${clip}`).toBeTruthy();
      for (const lang of langs) {
        const text = paSubtitle(clip, lang);
        expect(text, `mangler ${clip} på ${lang}`).toBeTypeOf('string');
        expect(text.trim().length).toBeGreaterThan(3);
      }
    }
    expect(paSubtitle('pa_gate0', 'unknown')).toBe(PA_SUBTITLES.pa_gate0.en);
    expect(paSubtitle('nonexistent', 'en')).toBeNull();
  });
});
