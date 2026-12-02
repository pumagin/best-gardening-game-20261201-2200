// Sunpetal Acres — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder, plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network
// request). The program copies game/ and screenshots/ beside this file to /output
// and writes /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. It runs twice in the grader and both runs must write the
// same bytes, so it never reads the clock, the network, or anything outside the
// repository: the same files in give the same files out.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear the output directory's children (never the directory itself: the grader
// mounts it as a volume) so a stale file from an earlier run cannot sneak in.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse
// an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files, in all, or a path under
// game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print what the entry is missing and
  // exit 1. The grader keeps a run's output, so a local run is where this is read.
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/**
 * Every problem buildDossier would refuse this entry for, one line each, from a
 * quick walk of the output tree: the game folder, its index, the screenshots.
 * It reads only directory listings and each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    found.push('dossier: game/ is missing or not a directory');
  } else if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.') && statSync(join(shotsDir, name)).isFile())
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    }
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const bytes = statSync(path).size;
      if (bytes > Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES)) {
        found.push(`dossier cap: screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes (max 262,144)`);
      }
      const head = Buffer.alloc(8);
      const fd = readHead(path, head);
      if (fd !== null) {
        if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
          found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
        }
      }
    }
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

// Read a file's first 8 bytes without pulling the whole file in.
function readHead(path: string, head: Buffer): Buffer | null {
  let fd: number | null = null;
  try {
    fd = openSync(path, 'r');
    readSync(fd, head, 0, 8, 0);
    return head;
  } catch {
    return null;
  } finally {
    if (fd !== null) closeSync(fd);
  }
}
