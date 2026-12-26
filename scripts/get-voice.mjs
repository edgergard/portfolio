/**
 * Puts the files of the assistant's voice into voice/ (git-ignored, about 150 MB): the build runs
 * it, for a local run use `npm run voice`. The voice is Supertonic 3, an open model that reads
 * English and Ukrainian on an ordinary processor, so reading aloud costs nothing.
 * Model: https://huggingface.co/supertone-oss-archive/supertonic-3, OpenRAIL-M licence.
 *
 * Every file is pinned to a revision and checked by its hash. When a file can't be had the build
 * goes on: the site works, and the assistant answers in text only until the next build.
 */
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { copyFile, link, mkdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

/** Who speaks, in both languages: one of the ten below. Changing the voice is this one line. */
const VOICE = 'M4';

const VOICES = {
  F1: 'bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2',
  F2: '7c722c6a72707b1a77f035d67f0d1351ba187738e06f7683e8c72b1df3477fc6',
  F3: '12f6ef2573baa2defa1128069cb59f203e3ab67c92af77b42df8a0e3a2f7c6ab',
  F4: 'c2fa764c1225a76dfc3e2c73e8aa4f70d9ee48793860eb34c295fff01c2e032b',
  F5: '45966e73316415626cf41a7d1c6f3b4c70dbc1ba2bee5c1978ef0ce33244fc8d',
  M1: 'e35604687f5d23694b8e91593a93eec0e4eca6c0b02bb8ed69139ab2ea6b0a5b',
  M2: 'b76cbf62bac707c710cf0ae5aba5e31eea1a6339a9734bfae33ab98499534a50',
  M3: 'ea1ac35ccb91b0d7ecad533a2fbd0eec10c91513d8951e3b25fbba99954e159b',
  M4: 'ca8eefad4fcd989c9379032ff3e50738adc547eeb5e221b82593a6d7b3bac303',
  M5: 'dd22b92740314321f8ae11c5e87f8dd60d060f15dd3a632b5adf77f471f77af2',
};

const HUB = 'https://huggingface.co';
const ORIGINAL = `${HUB}/supertone-oss-archive/supertonic-3/resolve/aafc6e32416a594460b32413efc49d7fe4ce6d46`;
// The same model in smaller numbers: whole, it does not fit into a function on Vercel.
const HALF = `${HUB}/vikasghodke/supertonic-3-fp16-onnx/resolve/44f0620b9494b3ab0e925ec4ed5be3827cc1a2aa`;
const QUARTER = `${HUB}/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4`;

const FILES = [
  {
    name: 'vector_estimator.onnx',
    url: `${QUARTER}/vector_estimator.int8.onnx`,
    sha256: '20cd86fa5c6effedfda0e7cffe5b0569ca401c440a0c3a1d72bf39286c0db3fd',
  },
  {
    name: 'vocoder.onnx',
    url: `${HALF}/onnx/vocoder.onnx`,
    sha256: '06613d090a3c65847cf49be37e2b0e45963ed648944ce11d4bf252cec9a2d5e3',
  },
  {
    name: 'text_encoder.onnx',
    url: `${HALF}/onnx/text_encoder.onnx`,
    sha256: 'a4d4405c8ae4893100e430f8fe634d930437996cf562ddbbe0168965f0d95ae3',
  },
  {
    name: 'duration_predictor.onnx',
    url: `${ORIGINAL}/onnx/duration_predictor.onnx`,
    sha256: 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db',
  },
  {
    name: 'unicode_indexer.json',
    url: `${ORIGINAL}/onnx/unicode_indexer.json`,
    sha256: '9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f',
  },
  { name: 'style.json', url: `${ORIGINAL}/voice_styles/${VOICE}.json`, sha256: VOICES[VOICE] },
  {
    name: 'LICENSE',
    url: `${ORIGINAL}/LICENSE`,
    sha256: '0d944a9110fed9a9602d60e0423a272903e7bd21ab060490774efc77c2275e9f',
  },
];

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const VOICE_DIR = path.join(ROOT, 'voice');
/** Vercel keeps this folder between builds, so the files are downloaded once. */
const CACHE_DIR = path.join(ROOT, '.next', 'cache', 'voice');
const ATTEMPTS = 5;
const PATIENCE_MS = 120_000;

const wait = ms => new Promise(resolve => {
  setTimeout(resolve, ms);
});

const hashOf = async file => {
  const hash = createHash('sha256');

  await pipeline(createReadStream(file), hash);

  return hash.digest('hex');
};

const has = async (file, sha256) =>
  await stat(file).then(found => found.isFile(), () => false) && await hashOf(file) === sha256;

const download = async (url, file, sha256) => {
  const part = `${file}.part`;

  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE_MS) });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`);
      }

      await pipeline(Readable.fromWeb(response.body), createWriteStream(part));

      const found = await hashOf(part);

      if (found !== sha256) {
        throw new Error(`another file came: ${found}`);
      }

      await rename(part, file);

      return;
    } catch (error) {
      await rm(part, { force: true });

      if (attempt === ATTEMPTS) {
        throw new Error(`${url}: ${error.cause?.message ?? error.message}`);
      }

      // The hub asks an address that downloads a lot to wait for about half a minute.
      await wait(attempt * 5000);
    }
  }
};

/** A second name for the same bytes, or a copy where that can't be done. */
const place = async (from, to) => {
  await rm(to, { force: true });
  await link(from, to).catch(() => copyFile(from, to));
};

try {
  await mkdir(CACHE_DIR, { recursive: true });
  await mkdir(VOICE_DIR, { recursive: true });
  let fresh = 0;

  for (const { name, url, sha256 } of FILES) {
    const placed = path.join(VOICE_DIR, name);
    const cached = path.join(CACHE_DIR, sha256);

    if (await has(placed, sha256)) {
      continue;
    }

    if (!await has(cached, sha256)) {
      await download(url, cached, sha256);
      fresh += 1;
    }

    await place(cached, placed);
  }

  console.log(`The assistant's voice (${VOICE}) is in place, ${fresh} files downloaded.`);
} catch (error) {
  // Half a voice is no voice.
  await rm(VOICE_DIR, { recursive: true, force: true });
  console.warn(`\nWARNING: no voice for the assistant, it will answer in text only.\n${error.message}\n`);
}
