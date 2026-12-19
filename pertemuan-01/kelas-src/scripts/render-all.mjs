// Render semua komposisi ke ../video/<id>.mp4 (1920x1080, H.264).
// Pemakaian: npm run render            -> semua animasi (flowchart dirender untuk skor 74 dan 75)
//            npm run render -- flowchart-74 tipe   -> hanya yang disebut
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../video');
fs.mkdirSync(outDir, {recursive: true});

const ALL = ['dekomposisi', 'pola', 'abstraksi', 'flowchart-74', 'flowchart-75', 'variabel', 'tipe', 'print85', 'komentar'];
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ALL;

console.log('Bundling...');
const serveUrl = await bundle({entryPoint: path.resolve(here, '../src/remotion-entry.tsx')});

for (const name of wanted) {
  const [id, score] = name.split('-');
  const inputProps = id === 'flowchart' ? {embedded: false, score: Number(score || 74)} : {embedded: false};
  const composition = await selectComposition({serveUrl, id, inputProps});
  const outputLocation = path.join(outDir, `${name}.mp4`);
  const t0 = Date.now();
  await renderMedia({composition, serveUrl, codec: 'h264', outputLocation, inputProps, chromiumOptions: {gl: 'angle'}});
  console.log(`${name}: ${outputLocation} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
