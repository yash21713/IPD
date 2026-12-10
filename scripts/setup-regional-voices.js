import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { download } from './model-download.js';

const root = fileURLToPath(new URL('../.runtime/', import.meta.url));
const publishers = [
  'https://huggingface.co/sriram09764/itantra-tts-onnx/resolve/d1ab0f5bbebd864ddc754e3f28e51cae1fc28c44/',
  'https://huggingface.co/naklitechie/mms-tts-pa-ONNX/resolve/d025ec8d09091ee1832ac38d1c452a843e5b0ceb/',
  'https://huggingface.co/parismitaglobalsolutions/indicconformer-sherpa-onnx/resolve/9721eb71eea141fae0982cfcdb9dd2e3d4953c4a/',
];

const assets = [
  [0, "tts/gu/model.onnx", "gu/model.onnx", "fd5cb750dbb68cd26c0407880892714e99edd350a8b6d1f8cdbfcd7d27bec186"],
  [0, "tts/gu/tokens.txt", "gu/tokens.txt", "9ef410b7f5151c7a548a3a8d533067981ca2990670d3d443deaad50a0c287db1"],
  [0, "tts/ta/model.onnx", "ta/model.onnx", "76ffc01304ab07d97d4afc38f84404792bc031e38faffa2649b7e1c0180cdb73"],
  [0, "tts/ta/tokens.txt", "ta/tokens.txt", "c46fc28090f4cab83aa3592c82ec7bbef24d8e6990f2ba2f508fb307e37da4e5"],
  [0, "tts/te/model.onnx", "te/model.onnx", "5d68d362cc64220df385a946da3df4cde69b7f87edfcdaf7d35f847ceedee4a8"],
  [0, "tts/te/tokens.txt", "te/tokens.txt", "99d4e5a50f0ccd1d7096d3a7dbc99bb39593ff7a1357813eb169f3f22fe6523a"],
  [0, "tts/bn/model.onnx", "bn/model.onnx", "e59dbbb2c32aee0c1cdbf3bc4113e89761552c775090f8747fa1d11d7514b507"],
  [0, "tts/bn/tokens.txt", "bn/tokens.txt", "dccea18a779700cf02507b18ae5a7c77f382a25802ed671bd9c28fa82635a031"],
  [0, "tts/kn/model.onnx", "kn/model.onnx", "474903eacfb15c689e44f124273027a00ae18d77a5ef5a8ae8226d1c77e78d52"],
  [0, "tts/kn/tokens.txt", "kn/tokens.txt", "9e4719f47c7a846f2f746abcbdaeb811b245c29dd401ea408526e2abf192f05e"],
  [0, "tts/ml/model.onnx", "ml/model.onnx", "1b1c9e58c9f83a84e3d578ba5b047bc4312cae48fd9ac4c31bc4656898c90eae"],
  [0, "tts/ml/tokens.txt", "ml/tokens.txt", "0ceac1a6400b015cade17aec5c59a8c04d01aa968aca7c63e37afd3f34103ac0"],
  [0, "tts/or/model.onnx", "or/model.onnx", "ffbaf66b48f6bb9d7aa2e905868ca88d48664d54f82d7a01abd21e3d615e932b"],
  [0, "tts/or/tokens.txt", "or/tokens.txt", "56b48d3f33867d10d04c8a76cb9c2992e06e49039c8d762c98601002c71b1aa6"],
  [1, "tts/pa/model.onnx", "model.onnx", "b25586bf8b8549e101d59d661a0729d3c2670b3a2da317fabc13ce556e2deecc"],
  [1, "tts/pa/vocab.json", "vocab.json", "ba643cb11b99a180ec755ce6b7d7c9338afdd110a94d490f3a5e0898118e11d4"],
  [2, "odia/tokens.txt", "tokens.txt", "ee60967630213f31951817ac8b402b92ec18cce80718a24a49b388e56672dfb2"],
  [2, "odia/model.int8.onnx", "or/model.int8.onnx", "31730e06bd186bca5c3214003c2a0b5eeb3234d079b5b81aa72547adbe1c9be7"],
];

if (process.argv.includes('--indic-asr')) {
  const models = [
    ['gu', '822ed7f0b809bbd479275bf91c913d05564b88c0d082bbcba2f37999b88cb598'],
    ['ta', 'abb7b59d706b8d27ba3fb5e5e3db7671c9e1a09bf7bc6122de507c60030e65fb'],
    ['te', '710f176e33080f1be84b4f38bb5f33be3f522dcf4f191bf4d5cc89f7a85924f3'],
    ['bn', 'e9120a534f69df065314be468bf15579f1b92a4cd8c07ad119b80b69244718a8'],
    ['kn', 'b226ce7e4ea35b0dd66991964bd00e011b6b14b0fcdf4f7d1cccd777781c94dc'],
    ['ml', 'dcbdfa9f773db910508b40b703cb76c5974e8d4c6f123ea81265b40853c3f0c2'],
    ['pa', 'ccd02e5ae7e71b6719de517c2819ce570247c1d9e79b3348e76cfd5eb3e5dbbc'],
  ];
  assets.push(...models.map(([language, hash]) => [
    2, 'indic-asr/' + language + '/model.int8.onnx', language + '/model.int8.onnx', hash,
  ]));
}

for (let start = 0; start < assets.length; start += 4) {
  await Promise.all(assets.slice(start, start + 4).map(async ([publisher, local, upstream, sha]) => {
    const target = join(root, local);
    await mkdir(dirname(target), { recursive: true });
    await download(publishers[publisher] + upstream + '?download=true', target, sha);
  }));
}
console.log('Eight additional neural voices and the Odia recognizer are ready.');
if (process.argv.includes('--indic-asr')) console.log('Seven additional IndicConformer recognizers are ready.');
