import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const directory = fileURLToPath(new URL('../.runtime/whisper/', import.meta.url));
const model = join(directory, 'ggml-small.bin');
const modelHash = '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b';
const archiveHash = 'd824b1e37599f882b396e73f1ee0bfd5d0529f700314c48311dcbd00b803321d';

async function matchesHash(path, expected) {
  if (!existsSync(path)) return false;
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex') === expected;
}

async function download(url, path, hash) {
  if (await matchesHash(path, hash)) return;
  const partial = path + '.part';
  console.log(`Downloading ${url}`);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(240_000) });
    if (!response.ok || !response.body) throw new Error(`Download returned HTTP ${response.status}`);
    await pipeline(response.body, createWriteStream(partial));
    if (!await matchesHash(partial, hash)) throw new Error('Download checksum did not match');
    await rename(partial, path);
  } finally {
    await rm(partial, { force: true });
  }
}

await mkdir(directory, { recursive: true });
if (process.platform === 'win32' && process.arch === 'x64') {
  const binary = join(directory, 'Release', 'whisper-cli.exe');
  if (!existsSync(binary)) {
    const archive = join(directory, 'whisper.zip');
    await download('https://github.com/ggml-org/whisper.cpp/releases/download/v1.8.3/whisper-bin-x64.zip', archive, archiveHash);
    execFileSync('tar.exe', ['-xf', archive, '-C', directory], { stdio: 'inherit', windowsHide: true });
    if (!existsSync(binary)) throw new Error('whisper-cli.exe was missing from the extracted archive');
    await rm(archive, { force: true });
  }
} else {
  console.log('Install whisper.cpp separately and put whisper-cli on PATH, or set WHISPER_BIN.');
}

await download(
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin?download=true',
  model,
  modelHash,
);
console.log('The multilingual Whisper model is ready.');

const voiceRoot = fileURLToPath(new URL('../.runtime/tts/', import.meta.url));
const kokoro = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231';
const kokoroConfig = 'https://huggingface.co/hexgrad/Kokoro-82M/resolve/f3ff3571791e39611d31c381e3a41a3af07b4987/config.json';
const bol = 'https://huggingface.co/shreyask/bol-tts-marathi-onnx/resolve/985c7c42652bc9353598cc7ea8e086512bb04643';
const voiceAssets = [
  ['kokoro/model.onnx', `${kokoro}/onnx/model_quantized.onnx`, 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'],
  ['kokoro/config.json', kokoroConfig, '5abb01e2403b072bf03d04fde160443e209d7a0dad49a423be15196b9b43c17f'],
  ['kokoro/bf_emma.bin', `${kokoro}/voices/bf_emma.bin`, '669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73'],
  ['kokoro/hf_alpha.bin', `${kokoro}/voices/hf_alpha.bin`, '040be6a4425411cc01fda5fd06693c76bfa78572632852bc8cda9c99232ffb56'],
  ['bol/model.onnx', `${bol}/onnx/model.onnx`, '9281f8616059bda80c18135a499071ed9fa9e67ea2f3cd5cf8027178c2f88a84'],
  ['bol/config.json', `${bol}/config.json`, '99ed14b703b54e114406a4ec608170f006ea6bbbbfa51c998e8504e38e8b2e63'],
  ['bol/mf_asha.pt', `${bol}/voices/mf_asha.pt`, '563090a5f61a8670f88c031cbf525bf627d56c3848431c38c3f95a29304a1937'],
];
await Promise.all(['kokoro', 'bol'].map(model => mkdir(join(voiceRoot, model), { recursive: true })));
await Promise.all(voiceAssets.map(([file, url, hash]) => download(`${url}?download=true`, join(voiceRoot, file), hash)));
console.log('Neural voices for English, Hindi and Marathi are ready.');
