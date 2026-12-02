// ABYSSAL TIDE — entrypoint. One job: copy game/ and screenshots/ into the
// output directory and write dossier.json with the kit's buildDossier.
// Dotfiles never reach the output: a stray .gitkeep in /output fails the
// gate, so both copies filter names that start with a dot. The output
// directory itself is never removed — the grader owns it and it is read-only.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function skipDotfiles(src: string): boolean {
  return !basename(src).startsWith('.');
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true, filter: skipDotfiles });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true, filter: skipDotfiles });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

