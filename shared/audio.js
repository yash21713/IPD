export const voiceSampleRate = 16_000;
export const voiceLimitSeconds = 20;
export const waveHeaderSize = 44;
export const maxWaveBytes = waveHeaderSize + voiceSampleRate * voiceLimitSeconds * 2;

export function pcmWave(samples, sampleRate) {
  const wave = new DataView(new ArrayBuffer(waveHeaderSize + samples.length * 2));
  for (const [start, text] of [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']]) {
    for (let i = 0; i < text.length; i++) wave.setUint8(start + i, text.charCodeAt(i));
  }
  wave.setUint32(4, wave.byteLength - 8, true);
  wave.setUint32(16, 16, true);
  wave.setUint16(20, 1, true);
  wave.setUint16(22, 1, true);
  wave.setUint32(24, sampleRate, true);
  wave.setUint32(28, sampleRate * 2, true);
  wave.setUint16(32, 2, true);
  wave.setUint16(34, 16, true);
  wave.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    wave.setInt16(waveHeaderSize + i * 2, value * (value < 0 ? 32768 : 32767), true);
  }
  return wave.buffer;
}
