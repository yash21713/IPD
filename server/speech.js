import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, rmdir, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { languages } from '../shared/languages.js';
import { maxWaveBytes, voiceSampleRate, waveHeaderSize } from '../shared/audio.js';
import { hasIndicModel, recognizeIndic } from './indic-asr.js';

const execute = promisify(execFile);
const whisperDir = fileURLToPath(new URL('../.runtime/whisper/', import.meta.url));
const bundledWindows = join(whisperDir, 'Release', 'whisper-cli.exe');
const whisperBin = process.env.WHISPER_BIN || (process.platform === 'win32' && existsSync(bundledWindows)
  ? bundledWindows : 'whisper-cli');
const whisperModel = process.env.WHISPER_MODEL || join(whisperDir, 'ggml-small.bin');
const threads = String(Math.min(6, availableParallelism()));
let activeTranscriptions = 0;

export function readWave(wave) {
  if (!Buffer.isBuffer(wave) || wave.length < waveHeaderSize + voiceSampleRate / 2 ||
      wave.length > maxWaveBytes || wave.length % 2 !== 0) return 'invalidAudio';
  if (wave.toString('ascii', 0, 4) !== 'RIFF' || wave.readUInt32LE(4) !== wave.length - 8 ||
      wave.toString('ascii', 8, 16) !== 'WAVEfmt ' || wave.readUInt32LE(16) !== 16 ||
      wave.readUInt16LE(20) !== 1 || wave.readUInt16LE(22) !== 1 || wave.readUInt32LE(24) !== voiceSampleRate ||
      wave.readUInt32LE(28) !== voiceSampleRate * 2 || wave.readUInt16LE(32) !== 2 || wave.readUInt16LE(34) !== 16 ||
      wave.toString('ascii', 36, 40) !== 'data' || wave.readUInt32LE(40) !== wave.length - waveHeaderSize) return 'invalidAudio';

  let peak = 0;
  for (let offset = waveHeaderSize; offset < wave.length; offset += 2) {
    peak = Math.max(peak, Math.abs(wave.readInt16LE(offset)));
  }
  return peak < 120 ? 'noSpeech' : null;
}

export async function transcribe(audio, language, signal) {
  const indic = hasIndicModel(language);
  if (!indic && (!languages[language].whisper || !existsSync(whisperModel))) {
    return { error: 'speechUnavailable', status: 503 };
  }
  if (activeTranscriptions >= 2) return { error: 'speechBusy', status: 503 };
  activeTranscriptions += 1;
  let directory;
  try {
    let stdout;
    if (indic) {
      stdout = await recognizeIndic(audio, language);
    } else {
      directory = await mkdtemp(join(tmpdir(), 'jansathi-'));
      const wav = join(directory, 'question.wav');
      await writeFile(wav, audio, { signal });
      ({ stdout } = await execute(whisperBin, [
        '-m', whisperModel, '-f', wav, '-l', languages[language].whisper, '-t', threads, '-np', '-nt', '-ng',
      ], { signal, timeout: 30_000, windowsHide: true, maxBuffer: 64 * 1024 }));
    }
    const text = stdout.trim().replace(/\s+/g, ' ').slice(0, 600);
    return text && /[\p{L}\p{N}]/u.test(text.replace(/\[[^\]]*\]|\([^)]*\)/g, ''))
      ? { text }
      : { error: 'noSpeech', status: 422 };
  } catch (error) {
    return error.code === 'ENOENT'
      ? { error: 'speechUnavailable', status: 503 }
      : { error: 'speechFailed', status: 502 };
  } finally {
    activeTranscriptions -= 1;
    if (directory) {
      await rm(join(directory, 'question.wav'), { force: true }).catch(() => {});
      await rmdir(directory).catch(() => {});
    }
  }
}
