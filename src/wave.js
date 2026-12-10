import { pcmWave, voiceLimitSeconds, voiceSampleRate } from '../shared/audio.js';

export function encodeWave(samples, inputRate) {
  const scale = inputRate / voiceSampleRate;
  const length = Math.min(Math.floor(samples.length / scale), voiceSampleRate * voiceLimitSeconds);
  const resampled = new Float32Array(length);

  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * scale);
    const end = Math.max(start + 1, Math.floor((i + 1) * scale));
    let total = 0;
    for (let j = start; j < end; j++) total += samples[j];
    resampled[i] = total / (end - start);
  }
  return pcmWave(resampled, voiceSampleRate);
}
