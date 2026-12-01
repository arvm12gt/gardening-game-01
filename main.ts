// Frostbloom — make.fun program entrypoint (program/v1).
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts. The grader runs this program as uid 65534
// against a read-only repository and a root-owned /output mount point, so
// it never removes, renames or chmods the output directory itself: it
// clears only the directory's contents, and it makes any copied tree
// writable before deleting it (repository copies keep 0444/0555 modes).
// The program runs twice and both runs must write the same bytes, so
// every step below is deterministic: fixed copy order, no timestamps.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

/** The output directory: /output in the grader, MAKEFUN_OUTPUT_DIR outside it. */
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** This repository's root: the directory holding this file. */
const REPO_ROOT = new URL('.', import.meta.url).pathname;

/** Make a copied tree writable, bottom-up, so a later clear can delete it. */
function makeTreeWritable(path: string): void {
  const st = statSync(path);
  if (st.isDirectory()) {
    for (const entry of readdirSync(path)) makeTreeWritable(join(path, entry));
    chmodSync(path, 0o755);
  } else {
    chmodSync(path, 0o644);
  }
}

/** Clear only the contents of a directory, never the directory itself. */
function clearDirectoryContents(dir: string): void {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    makeTreeWritable(path);
    rmSync(path, { recursive: true, force: true });
  }
}

/** Copy one top-level tree of the repository into the output directory. */
function copyTree(name: string): void {
  const src = join(REPO_ROOT, name);
  const dst = join(OUTPUT_DIR, name);
  if (!existsSync(src)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  cpSync(src, dst, { recursive: true });
}

mkdirSync(OUTPUT_DIR, { recursive: true });
clearDirectoryContents(OUTPUT_DIR);
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(OUTPUT_DIR, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
