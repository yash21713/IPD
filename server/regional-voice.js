import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { InferenceSession, Tensor } from 'onnxruntime-node';
import { pcmWave } from '../shared/audio.js';
import { asciiDigits } from '../shared/money.js';

const voices = new Map();
const sampleRate = 16_000;
const spoken = {
  gu: ['યુપીઆઈ', 'ઓટીપી', 'પિન', 'રૂપિયા'], ta: ['யுபிஐ', 'ஓடிபி', 'பின்', 'ரூபாய்'],
  te: ['యూపీఐ', 'ఓటీపీ', 'పిన్', 'రూపాయలు'], bn: ['ইউপিআই', 'ওটিপি', 'পিন', 'টাকা'],
  kn: ['ಯುಪಿಐ', 'ಓಟಿಪಿ', 'ಪಿನ್', 'ರೂಪಾಯಿ'], ml: ['യുപിഐ', 'ഒടിപി', 'പിൻ', 'രൂപ'],
  pa: ['ਯੂਪੀਆਈ', 'ਓਟੀਪੀ', 'ਪਿਨ', 'ਰੁਪਏ'], or: ['ୟୁପିଆଇ', 'ଓଟିପି', 'ପିନ୍', 'ଟଙ୍କା'],
};

function loadVoice(language) {
  if (!voices.has(language)) {
    const pending = (async () => {
      const folder = new URL('../.runtime/tts/' + language + '/', import.meta.url);
      const punjabi = language === 'pa';
      const raw = await readFile(new URL(punjabi ? 'vocab.json' : 'tokens.txt', folder), 'utf8');
      const tokens = punjabi ? new Map(Object.entries(JSON.parse(raw)))
        : new Map(raw.split(/\r?\n/u).flatMap(line => {
          const match = line.match(/^(.*) (\d+)$/u);
          return match ? [[match[1], +match[2]]] : [];
        }));
      const session = await InferenceSession.create(fileURLToPath(new URL('model.onnx', folder)), {
        executionProviders: ['cpu'], intraOpNumThreads: 2, interOpNumThreads: 1,
      });
      return { session, tokens, punjabi };
    })().catch(error => { voices.delete(language); throw error; });
    voices.set(language, pending);
  }
  return voices.get(language);
}

export async function regionalSpeech(text, language, signal) {
  const { session, tokens, punjabi } = await loadVoice(language);
  const [upi, otp, pin, currency] = spoken[language];
  const blank = tokens.get('_') ?? 0;
  const clean = asciiDigits(text.normalize('NFC'))
    .replace(/\bUPI\b/giu, upi).replace(/\bOTP\b/giu, otp).replace(/\bPIN\b/giu, pin)
    .replace(/₹\s*([\d,.]+)/gu, '$1 ' + currency)
    .replace(/[,\u200c\u200d]/gu, '').replace(/\s+/gu, ' ').trim();
  const phrases = clean.match(/.{1,125}(?:\s|$)|\S{1,125}/gu) ?? [];
  const audio = [];
  for (const phrase of phrases) {
    if (signal?.aborted) return null;
    const ids = [...phrase].filter(token => tokens.has(token)).flatMap(token => [tokens.get(token), blank]);
    if (!ids.length) continue;
    ids.unshift(blank);
    const shape = [1, ids.length];
    const input = new Tensor('int64', BigInt64Array.from(ids, BigInt), shape);
    const feeds = punjabi
      ? { input_ids: input, attention_mask: new Tensor('int64', new BigInt64Array(ids.length).fill(1n), shape) }
      : { x: input };
    const output = await session.run(feeds);
    const samples = (output.audio ?? output.waveform)?.data;
    if (samples?.length) audio.push(samples);
  }
  if (!audio.length) return null;
  const gap = 2000;
  const samples = new Float32Array(audio.reduce((length, part) => length + part.length, 0) + gap * (audio.length - 1));
  let offset = 0;
  for (const part of audio) {
    samples.set(part, offset);
    offset += part.length + gap;
  }
  return Buffer.from(pcmWave(samples, sampleRate));
}
