#!/usr/bin/env node
/**
 * Puts the staff name badge on the receptionist in the reception clips (Remotion overlay on the original clip).
 *
 *   node scripts/render-name-tag.mjs [VID-COMPARE-A-01 ...]   (no ids: every clip in video-tools/name-tag/tracks)
 *
 * Input: the clips without the badge, kept in archive/media/originals/. Where the badge sits in each frame comes
 * from video-tools/name-tag/tracks/<id>.json (built by video-tools/name-tag/build_tracks.py).
 * Output: public/media/<id>.mp4 (H.264 CRF 21, keyframe every second, the original AAC audio copied as is) and
 * public/media/POSTER-<id>.jpg (frame 15, as before).
 */
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOL = path.join(ROOT, 'video-tools', 'name-tag');
const ORIG = path.join(ROOT, 'archive', 'media', 'originals');
const MEDIA = path.join(ROOT, 'public', 'media');
const BROWSER = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const POSTER_FRAME = 15;
const CRF = 21; // about 2 Mb/s, like the other clips in the course

const all = fs.readdirSync(path.join(TOOL, 'tracks')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
for (const id of ids) if (!all.includes(id)) throw new Error(`no track for ${id}`);

// The bundle's public folder: the untouched clips and the logo.
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'name-tag-'));
const pub = path.join(work, 'public');
fs.mkdirSync(pub);
for (const id of ids) fs.copyFileSync(path.join(ORIG, `${id}.mp4`), path.join(pub, `${id}.mp4`));
fs.copyFileSync(path.join(MEDIA, 'LOGO-MACCABIDENT-01.png'), path.join(pub, 'LOGO-MACCABIDENT-01.png'));

const serveUrl = await bundle({ entryPoint: path.join(TOOL, 'src', 'index.ts'), publicDir: pub });
const browserExecutable = fs.existsSync(BROWSER) ? BROWSER : null;

for (const id of ids) {
  const composition = await selectComposition({ serveUrl, id, browserExecutable });
  const mov = path.join(work, `${id}.mov`);
  // Lossless enough for the one H.264 encode that follows, so the clip is compressed only once more than delivered.
  await renderMedia({ composition, serveUrl, codec: 'prores', proResProfile: 'hq', outputLocation: mov, muted: true, browserExecutable });
  const out = path.join(MEDIA, `${id}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mov, '-i', path.join(ORIG, `${id}.mp4`), '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(CRF), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-g', '24', '-keyint_min', '24', '-sc_threshold', '0', '-c:a', 'copy', '-movflags', '+faststart', out]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', `select=eq(n\\,${POSTER_FRAME})`, '-frames:v', '1', '-q:v', '3', path.join(MEDIA, `POSTER-${id}.jpg`)]);
  console.log(`✔ ${id} → public/media/${id}.mp4, POSTER-${id}.jpg`);
}
fs.rmSync(work, { recursive: true, force: true });
