import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';

async function matchesHash(path, expected) {
  if (!existsSync(path)) return false;
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex') === expected;
}

export async function download(url, path, hash) {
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
