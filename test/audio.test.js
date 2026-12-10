import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readWave } from '../server/speech.js';
import { maxWaveBytes, pcmWave, voiceSampleRate } from '../shared/audio.js';
import { encodeWave } from '../src/wave.js';

test('48 kHz browser recordings are converted to the mono PCM input Whisper expects', () => {
  const recorded = new Float32Array(48_000).fill(0.2);
  const wave = Buffer.from(encodeWave(recorded, 48_000));
  assert.equal(wave.length, 44 + voiceSampleRate * 2);
  assert.equal(wave.readUInt32LE(24), voiceSampleRate);
  assert.equal(readWave(wave), null);
});

test('audio validation distinguishes silence from invalid and oversized payloads', () => {
  assert.equal(readWave(Buffer.from(pcmWave(new Float32Array(16_000), voiceSampleRate))), 'noSpeech');
  assert.equal(readWave(Buffer.from(pcmWave(new Float32Array(16_000), 24_000))), 'invalidAudio');
  assert.equal(readWave(Buffer.alloc(maxWaveBytes + 2)), 'invalidAudio');
});

test('WAV output preserves the speech engine sample rate and clips to PCM range', () => {
  const wave = Buffer.from(pcmWave(Float32Array.from([-2, 0, 2]), 24_000));
  assert.equal(wave.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wave.readUInt32LE(24), 24_000);
  assert.deepEqual([44, 46, 48].map(index => wave.readInt16LE(index)), [-32768, 0, 32767]);
});
