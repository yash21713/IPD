import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import ESpeakNg from 'espeak-ng';
import { InferenceSession, Tensor } from 'onnxruntime-node';
import { pcmWave } from '../shared/audio.js';
import { languages } from '../shared/languages.js';
import { regionalSpeech } from './regional-voice.js';

const voiceFiles = {
  en: { model: 'kokoro', style: 'bf_emma.bin', phonemizer: 'en-gb', speed: 0.94 },
  hi: { model: 'kokoro', style: 'hf_alpha.bin', phonemizer: 'hi', speed: 0.95 },
  mr: { model: 'bol', style: 'mf_asha.pt', phonemizer: 'mr', speed: 0.95 },
};
const speakingTerms = {
  en: { UPI: 'U P I', OTP: 'O T P', KYC: 'K Y C', RBI: 'R B I', EMI: 'E M I', PIN: 'pin', 1930: 'one nine three zero' },
  hi: { UPI: 'यू पी आई', OTP: 'ओ टी पी', KYC: 'के वाई सी', RBI: 'आर बी आई', EMI: 'ई एम आई', PIN: 'पिन', 1930: 'एक नौ तीन शून्य' },
  mr: { UPI: 'यू पी आय', OTP: 'ओ टी पी', KYC: 'के वाय सी', RBI: 'आर बी आय', EMI: 'ई एम आय', PIN: 'पिन', 1930: 'एक नऊ तीन शून्य' },
};
const modelCache = new Map();
const styleCache = new Map();
const sampleRate = 24_000;
const vectorSize = 256;
const styleBytes = 510 * vectorSize * 4;
let jobs = 0;

function cached(cache, key, load) {
  if (!cache.has(key)) {
    cache.set(key, load().catch(error => {
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}

function modelPath(model, file) {
  return new URL(`../.runtime/tts/${model}/${file}`, import.meta.url);
}

function loadModel(model) {
  return cached(modelCache, model, async () => {
    const { vocab } = JSON.parse(await readFile(modelPath(model, 'config.json'), 'utf8'));
    const session = await InferenceSession.create(fileURLToPath(modelPath(model, 'model.onnx')), {
      executionProviders: ['cpu'], intraOpNumThreads: 2, interOpNumThreads: 1,
    });
    return { session, vocab };
  });
}

function loadStyle(voice) {
  return cached(styleCache, voice.style, async () => {
    let bytes = await readFile(modelPath(voice.model, voice.style));
    if (voice.style.endsWith('.pt')) {
      const tensors = unzipSync(bytes, {
        filter: entry => entry.name.endsWith('/data/0') && entry.originalSize === styleBytes,
      });
      [bytes] = Object.values(tensors);
    }
    if (bytes?.length !== styleBytes) throw new Error('Invalid voice style');
    return new Float32Array(Uint8Array.from(bytes).buffer);
  });
}

function speechSegments(text, language) {
  const clean = text
    .replace(/[*_`#]/g, '')
    .replace(/\b(?:UPI|OTP|KYC|RBI|EMI|PIN|1930)\b|१९३०/gi, term => speakingTerms[language][term === '१९३०' ? 1930 : term.toUpperCase()])
    .replace(/₹\s*([\d०-९,]+(?:\.[\d०-९]+)?)/g, (_match, amount) => `${amount} ${language === 'en' ? 'rupees' : 'रुपये'}`)
    .replace(/\s+/g, ' ').trim();
  const segmenter = new Intl.Segmenter(language, { granularity: 'sentence' });
  return Array.from(segmenter.segment(clean), ({ segment }) => segment.match(/.{1,140}(?:\s|$)|\S{1,140}/gu) ?? []).flat();
}

async function phonemes(text, voice) {
  const engine = await ESpeakNg({
    arguments: ['-q', '-b', '1', '-v', voice.phonemizer, '--ipa=3', '--phonout=phrase', '--', text.trimEnd()],
  });
  const ipa = engine.FS.readFile('phrase', { encoding: 'utf8' }).trim();
  return ipa.replace(/\u200d/g, '').replace(/\r?\n/g, ', ') + (/[?？]$/.test(text.trim()) ? '?' : '.');
}

export async function synthesize(text, language, signal) {
  if (jobs >= 2) return null;
  jobs++;
  try {
    if (languages[language]?.script && !languages[language].script.test(text)) language = 'en';
    if (!voiceFiles[language]) return await regionalSpeech(text, language, signal);
    const voice = voiceFiles[language];
    const [{ session, vocab }, style] = await Promise.all([loadModel(voice.model), loadStyle(voice)]);
    const parts = [];
    for (const phrase of speechSegments(text, language)) {
      if (signal?.aborted) return null;
      const phones = await phonemes(phrase, voice);
      const ids = Array.from(phones, symbol => vocab[symbol]).filter(Number.isInteger);
      if (!ids.length || ids.length >= 510) continue;
      const tokens = BigInt64Array.from([0, ...ids, 0], BigInt);
      const offset = ids.length * vectorSize;
      const output = await session.run({
        input_ids: new Tensor('int64', tokens, [1, tokens.length]),
        style: new Tensor('float32', style.subarray(offset, offset + vectorSize), [1, vectorSize]),
        speed: new Tensor('float32', [voice.speed], [1]),
      });
      let audio = (output.audio ?? output.waveform)?.data;
      if (!audio?.length) continue;
      const duration = output.pred_dur?.data;
      if (duration?.length > 2) {
        const start = Number(duration[0]) * 600;
        const end = audio.length - Number(duration.at(-1)) * 600;
        if (end > start) audio = audio.subarray(start, end);
      }
      parts.push(audio);
    }
    if (!parts.length) return null;
    const pause = Math.round(sampleRate * 0.17);
    const samples = new Float32Array(parts.reduce((length, part) => length + part.length, 0) + pause * (parts.length - 1));
    let offset = 0;
    for (const part of parts) {
      samples.set(part, offset);
      offset += part.length + pause;
    }
    return Buffer.from(pcmWave(samples, sampleRate));
  } catch (error) {
    console.warn('JanSathi speech synthesis:', error.code ?? error.name);
    return null;
  } finally {
    jobs--;
  }
}
