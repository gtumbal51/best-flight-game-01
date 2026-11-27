// AURORA COURIER — a make.fun best-flight-game entry (Node 22, standard
// library only). The game is this directory's game/ folder: plain static
// files a desktop browser loads offline (game/index.html and its ES
// modules, no library and no network request). The program hands it in by
// copying game/ and screenshots/ from beside this file to /output and
// writing /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. It then self-checks the output: the game
// entry point exists, the screenshots are real renders inside the size
// caps, and the dossier is valid JSON.
//
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_FILES = ['index.html', 'src/config.js', 'src/random.js', 'src/world.js', 'src/input.js', 'src/physics.js', 'src/audio.js', 'src/render.js', 'src/shots.js', 'src/main.js'];
const SHOT_MAX_BYTES = 262144;
const SHOT_MIN_BYTES = 20000;

function fail(message: string): never {
  console.error(`self-check FAILED: ${message}`);
  process.exit(1);
}

function isImage(bytes: Buffer): boolean {
  // JPEG starts FF D8 FF; PNG starts 89 50 4E 47 0D 0A 1A 0A.
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return true;
  return false;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
// buildDossier returns bytes, not a string; decode them for the checks.
const dossierText = new TextDecoder().decode(dossier);
writeFileSync(join(out, 'dossier.json'), dossier);

// --- Self-check: the output must be a complete, playable entry. ---
// The grader runs the program twice and requires both runs to write the
// same bytes, so the dossier itself must be deterministic: rebuild it and
// confirm it is byte-identical to the one already written.
const dossierAgain = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (dossierAgain.length !== dossier.length || !dossierAgain.every((b, i) => b === dossier[i])) {
  fail('dossier is not deterministic across builds');
}
for (const rel of GAME_FILES) {
  const p = join(out, 'game', rel);
  if (!existsSync(p)) fail(`missing game file ${rel}`);
  if (statSync(p).size === 0) fail(`empty game file ${rel}`);
}
const index = readFileSync(join(out, 'game', 'index.html'), 'utf8');
if (!index.includes('src/main.js')) fail('game/index.html does not load src/main.js');
if (!index.includes('<canvas')) fail('game/index.html has no canvas');

const shotDir = join(out, 'screenshots');
const shots = readdirSync(shotDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
if (shots.length < 3 || shots.length > 4) fail(`expected 3-4 screenshots, found ${shots.length}`);
for (const name of shots) {
  const p = join(shotDir, name);
  const size = statSync(p).size;
  if (size > SHOT_MAX_BYTES) fail(`screenshot ${name} is ${size} bytes, over the 256 KiB cap`);
  if (size < SHOT_MIN_BYTES) fail(`screenshot ${name} is only ${size} bytes, suspiciously small for a real render`);
  if (!isImage(readFileSync(p))) fail(`screenshot ${name} is not a JPEG or PNG`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(dossierText);
} catch {
  fail('dossier.json is not valid JSON');
}
if (typeof parsed !== 'object' || parsed === null) fail('dossier.json is not an object');

console.log(`AURORA COURIER handed in: ${GAME_FILES.length} game files, ${shots.length} screenshots (${shots.join(', ')}), dossier ${dossierText.length} bytes. Self-check passed.`);
