// Black Friday deal finder — entrypoint (Node 22, standard library only).
//
// The site itself is the static app/ folder beside this file: plain HTML, CSS
// and ES modules, no build step, and the 27 deals it shows live in its own
// data.js. The screenshots/ folder holds real renders of that site. This
// program is only the handoff: it copies both folders into the output
// directory and writes dossier.json there, using the vendored make.fun
// library (vendor/makefun-frontend.ts, left exactly as the kit shipped it).
// It reads nothing from the network and writes the same bytes every run.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fresh output directory, then the site and its screenshots, copied whole.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The dossier is the judge's view of the entry: the first load's files and
// bytes, the screenshots, and the source outline. It must be byte for byte
// what the vendored library writes, so the caps below mirror the scorer's
// gate (reference/gate.json): at most 4 screenshots of 256 KiB, app/ at
// most 993 files and 16 MiB, and the dossier text itself capped.
const dossierPath = join(out, 'dossier.json');
writeFileSync(
  dossierPath,
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

// A short build summary on stdout (never into /output, so the bytes the
// grader compares stay identical run to run).
const countFiles = (dir) => {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
};
const shots = readdirSync(join(out, 'screenshots')).filter((f) => !f.startsWith('.'));
console.log(
  `deal-finder: app/ (${countFiles(join(out, 'app'))} files) + ${shots.length} screenshot(s) -> ${out} (dossier.json ${statSync(dossierPath).size} bytes)`,
);
