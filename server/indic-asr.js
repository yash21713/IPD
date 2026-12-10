import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceSampleRate, waveHeaderSize } from '../shared/audio.js';

const runtime = fileURLToPath(new URL('../.runtime/', import.meta.url));
const tokens = join(runtime, 'odia', 'tokens.txt');
const models = new Map(['gu', 'ta', 'te', 'bn', 'kn', 'ml', 'pa', 'or'].map(language => [
  language, join(runtime, language === 'or' ? 'odia' : 'indic-asr/' + language, 'model.int8.onnx'),
]));
const recognizers = new Map();

export function hasIndicModel(language) {
  return models.has(language) && existsSync(models.get(language)) && existsSync(tokens);
}

async function loadRecognizer(language) {
  const model = models.get(language);
  if (!existsSync(model) || !existsSync(tokens)) {
    const error = new Error('Regional recognition model is missing');
    error.code = 'ENOENT';
    throw error;
  }
  const { default: sherpa } = await import('sherpa-onnx-node');
  return sherpa.OfflineRecognizer.createAsync({
    featConfig: { sampleRate: voiceSampleRate, featureDim: 80 },
    modelConfig: { nemoCtc: { model }, tokens, numThreads: 3, provider: 'cpu' },
    decodingMethod: 'greedy_search',
  });
}

export async function recognizeIndic(wave, language) {
  if (!recognizers.has(language)) {
    recognizers.set(language, loadRecognizer(language).catch(error => { recognizers.delete(language); throw error; }));
  }
  const engine = await recognizers.get(language);
  const samples = new Float32Array((wave.length - waveHeaderSize) / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = wave.readInt16LE(waveHeaderSize + 2 * i) / 32768;
  const stream = engine.createStream();
  stream.acceptWaveform({ sampleRate: voiceSampleRate, samples });
  const result = await engine.decodeAsync(stream);
  return result.text;
}
