// Builds the tool an AI agent runs, and what the browser loads, into public/js/: the interface and its style sheets, bundled
// and minified, and the translations, one file per language. `--watch` rebuilds on change.
import { context } from 'esbuild';
import type { BuildOptions } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

/** The two pages and the design system. What the pages share is put in chunks of its own. */
const interfaceBundle: BuildOptions = {
  absWorkingDir: fileURLToPath(root),
  entryPoints: [
    { in: 'web/app.ts', out: 'app' },
    { in: 'web/styleguide.ts', out: 'styleguide' },
    { in: 'public/design/index.css', out: 'design' },
  ],
  outdir: 'public/js',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  sourcemap: true,
  // What was written is what the worker is marked with.
  metafile: true,
  // The licences of the libraries bundled stay with their code.
  legalComments: 'eof',
  loader: { '.woff2': 'file' },
  logLevel: 'info',
};

/**
 * The service worker, alone in one file: a browser loads it by itself, apart from the pages, and it
 * shares no chunk with them. Served as /sw.js (src/tooling/http/server.ts). It carries the mark of
 * the interface it was built with, and forgets what it kept of another (web/worker.ts).
 */
const workerBundle = (mark: string): BuildOptions => ({
  absWorkingDir: fileURLToPath(root),
  entryPoints: [{ in: 'web/worker.ts', out: 'worker' }],
  outdir: 'public/js',
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  define: { BUILD: JSON.stringify(mark) },
  logLevel: 'info',
});

/** The command-line tool of an AI agent, alone in one file it runs with Node.js, from anywhere. Served as /agent/saras.mjs. */
const agentBundle: BuildOptions = {
  absWorkingDir: fileURLToPath(root),
  entryPoints: [{ in: 'cli/saras.ts', out: 'agent' }],
  outdir: 'public/js',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  banner: { js: '#!/usr/bin/env node' },
  logLevel: 'info',
};

/** The mark of an interface: a digest of the files written for it, in the order of their names. */
function markOf(written: string[]): string {
  const digest = createHash('sha256');
  for (const path of written.filter((path) => !path.endsWith('.map')).sort()) digest.update(path).update(readFileSync(new URL(path, root)));
  return digest.digest('hex').slice(0, 12);
}

interface Catalogue {
  languages: { tag: string }[];
  sections: string[];
}

/** One file per language, made of its sections: the interface asks for a single one. */
function bundleTranslations(): void {
  const { languages, sections } = read('public/i18n/index.json') as Catalogue;
  mkdirSync(new URL('public/js/i18n/', root), { recursive: true });
  for (const { tag } of languages) {
    const messages = Object.fromEntries(sections.map((section) => [section, read(`public/i18n/${tag}/${section}.json`)]));
    writeFileSync(new URL(`public/js/i18n/${tag}.json`, root), JSON.stringify(messages));
  }
}

const watching = process.argv.includes('--watch');
// The interface first: the worker is marked with what was written of it. While watching, the mark is that of the first bundle.
const building = await context(interfaceBundle);
const { metafile } = await building.rebuild();
bundleTranslations();
const worker = await context(workerBundle(markOf(Object.keys(metafile?.outputs ?? {}))));
await worker.rebuild();
const agent = await context(agentBundle);
await agent.rebuild();
const built = [building, worker, agent];
await Promise.all(built.map((bundle) => (watching ? bundle.watch() : bundle.dispose())));
