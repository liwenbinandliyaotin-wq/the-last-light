// The Last Light, the hand-in program (Node 22, standard library only):
// the game is this directory's game/ folder — plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library,
// no network request) — and this program hands it in. It copies game/
// and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail early, in plain words, when the entry is incomplete — before any
// copy runs, so a missing game/ never surfaces as a bare ENOENT from cpSync.
if (!isDirectory(join(here, 'game'))) {
  console.error('main.ts: game/ is missing beside main.ts (it holds the static files, its index.html at its root)');
  process.exit(1);
} else if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing (the page a browser opens, at game/\'s root)');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
// A clean rebuild: wipe the previous run's game/ and screenshots/ first,
// so a file deleted from the repository cannot linger in /output and make
// two runs differ.
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: only text_max_bytes shapes the dossier's
// bytes; the rest refuse an entry the scorer would refuse outright — more
// than 4 screenshots or one over 256 KiB, more than 993 entries in game/
// or 48 MiB of game files in all, or a path under game/ over 1000 bytes.
// game/ counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json, so the dossier leaves them room.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const dossierSize = lstatSync(join(out, 'dossier.json')).size;
  if (dossierSize > DOSSIER_MAX_BYTES) {
    // buildDossier caps the text it writes, so this should never fire; if
    // it does, say so plainly instead of printing a passing hand-in line.
    console.error(
      `main.ts: dossier.json is ${dossierSize.toLocaleString('en-US')} bytes (max ${DOSSIER_MAX_BYTES.toLocaleString('en-US')})`,
    );
    process.exitCode = 1;
  } else {
    reportHandIn(out, dossierSize);
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal it meets. List every one, so
  // the fix is visible in one local run instead of one refusal at a time.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: what buildDossier would refuse, all at once --------
//
// buildDossier itself reports only its first refusal. These helpers walk
// the same trees the library walks — game/ and screenshots/ — and collect
// every refusal, so a local run prints the whole list before submission.

/** One line saying what was handed in, with the dossier's size. */
function reportHandIn(outDir: string, dossierSize: number): void {
  const shotCount = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((name) => !name.startsWith('.')).length
    : 0;
  console.log(
    `The Last Light handed in: game/ and ${shotCount} screenshot${shotCount === 1 ? '' : 's'} copied to ${outDir}, dossier.json ${dossierSize.toLocaleString('en-US')} bytes.`,
  );
}

/** Format a count with thousands separators, for readable refusal lines. */
function formatCount(value: number): string {
  return value.toLocaleString('en-US');
}

/** True when `path` is a directory; false when it is missing or anything else. */
function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Read a directory's entries, or record that it cannot be read and yield none. */
function readEntries(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each: a cap (`dossier cap:`) with the path over it and what was measured,
 * or another rule a file breaks (`dossier:`). `root` is the directory the
 * kit hands in, game or app. It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const capValue = (kind: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${kind}`];

  // The game tree, walked the way buildDossier walks it: every file,
  // directory and link is an entry, and the files' sizes are summed.
  const treeDir = join(dir, root);
  const maxEntries = capValue('max_files') ?? Infinity;
  const maxTreeBytes = capValue('max_bytes') ?? Infinity;
  const maxPathBytes = capValue('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) {
    found.push(
      `dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`,
    );
  } else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const perTop: Map<string, number> = new Map();
    let entries = 0;
    const walk = (rel: string): void => {
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      for (const entry of readEntries(rel === '' ? treeDir : join(treeDir, rel), shown, found)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > maxPathBytes) {
          longPaths.push(
            `dossier cap: ${root}/${path} is a path of ${formatCount(Buffer.byteLength(path))} bytes (max ${formatCount(maxPathBytes)})`,
          );
        }
        entries += 1;
        const top = path.split('/')[0]!;
        perTop.set(top, (perTop.get(top) ?? 0) + 1);
        let stat;
        try {
          stat = lstatSync(join(treeDir, path));
        } catch {
          found.push(`dossier: ${root}/${path} cannot be read (it vanished while the tree was walked)`);
          continue;
        }
        if (stat.isDirectory()) {
          directories.push(path);
          walk(path);
        } else if (stat.isFile()) {
          files.push({ path, bytes: stat.size });
        } else {
          found.push(
            `dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`,
          );
        }
      }
    };
    walk('');
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) {
      found.push(`dossier cap: ... and ${formatCount(longPaths.length - 5)} more paths under ${root}/ over ${formatCount(maxPathBytes)} bytes`);
    }
    if (entries > maxEntries) {
      const biggest = [...perTop]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `${root}/${top}/ (${formatCount(count)})`);
      found.push(
        `dossier cap: ${root}/ has ${formatCount(entries)} files and directories (max ${formatCount(maxEntries)})${biggest.length > 0 ? `; the most in ${biggest.join(', ')}` : ''}`,
      );
    }
    const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    if (totalBytes > maxTreeBytes) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((file) => `${root}/${file.path} (${formatCount(file.bytes)} bytes)`);
      found.push(
        `dossier cap: ${root}/'s files come to ${formatCount(totalBytes)} bytes (max ${formatCount(maxTreeBytes)}); the largest: ${largest.join(', ')}`,
      );
    }
    const index = files.find((file) => file.path === 'index.html');
    if (directories.includes('index.html')) {
      found.push(`dossier: ${root}/index.html is a directory, not the page`);
    } else if (index === undefined) {
      found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(
        `dossier cap: ${root}/index.html is ${formatCount(index.bytes)} bytes (max ${formatCount(INDEX_HTML_MAX_BYTES)})`,
      );
    }
  }

  // screenshots/: its plain files whose names do not start with '.', in
  // name order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readEntries(shotsDir, 'screenshots/', found)
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) {
      found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${formatCount(shots.length)} files (max ${formatCount(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${formatCount(bytes)} bytes (max ${formatCount(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
