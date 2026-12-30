// Lager de skumle lydene (audio/eerie.js) i en bakgrunnstråd: de syntetiseres prøve for prøve, og en lyd kunne ta opptil
// 100 ms – midt i et bilde. Lydkonteksten finnes ikke her, så oppskriftene får en stedfortreder med samme sampleRate og
// createBuffer; prøvene sendes tilbake uten kopiering (audio/eerie-pool.js lager AudioBuffer av dem).
import { eerieBuffer } from './eerie.js';
import { radioBuffer } from './radio.js';
import { placedBuffer } from './placed-buffers.js';
import { impulseResponse } from './synth.js';

function fakeContext(sampleRate) {
  return {
    sampleRate,
    createBuffer(channels, length, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { length, numberOfChannels: channels, sampleRate: rate, duration: length / rate, getChannelData: (c) => data[c] };
    },
  };
}

self.onmessage = ({ data: { id, type, name, sampleRate, seconds, brightness } }) => {
  try {
    const ctx = fakeContext(sampleRate);
    const b = type === 'placed' ? placedBuffer(ctx, name)
      : type === 'reverb' ? impulseResponse(ctx, seconds, brightness)
      : name === 'radio' ? radioBuffer(ctx) : eerieBuffer(ctx, name);
    const channels = Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c));
    self.postMessage({ id, type, name, sampleRate: b.sampleRate, channels }, channels.map((c) => c.buffer));
  } catch (error) {
    self.postMessage({ id, type, name, error: String(error?.message ?? error) });
  }
};
