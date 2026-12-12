// Runs the scanners over the repository: `emb run harness:lint`. Says what it found and
// fails when it found something.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { crossings } from './boundaries.ts';
import type { Boundary } from './boundaries.ts';
import { brokenLinks } from './links.ts';
import { twinModules } from './twins.ts';
import type { Exception } from './twins.ts';

const root = new URL('../../', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8');
const exists = (path: string): boolean => existsSync(new URL(path, root));

/** The files of the repository, tracked or about to be, that still exist. */
const files = (...patterns: string[]): string[] =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...patterns], { cwd: root, encoding: 'utf8' }).trim().split('\n').filter((path) => path !== '' && exists(path));

/** The rules of the components' READMEs, "Must not", that are about who imports whom. */
const BOUNDARIES: Boundary[] = [
  { within: 'software/saras/src/domain', mayNotImport: ['express', 'software/saras/src/tooling/http'], why: 'the domain knows nothing of HTTP' },
  { within: 'software/saras/web', mayNotImport: ['software/saras/src', 'software/saras/test'], why: 'the browser reaches the server through /api, and shares only shared/ with it' },
  { within: 'software/saras/src', mayNotImport: ['software/saras/web', 'software/saras/test'], why: 'the server ships without the browser code and without the tests' },
  { within: 'software/saras/shared', mayNotImport: ['software/saras/src', 'software/saras/web', 'software/saras/test'], why: 'shared/ depends on nothing but itself' },
  { within: 'tests/operations', mayNotImport: ['software', 'express'], why: 'the operations are specified knowing nothing of what performs them' },
];

/** The modules allowed to have the same operations on two things: each entry names the decision that says why. */
const TWINS: Exception[] = [
  { modules: ['composing', 'replying'], why: 'decision 0078: a reply and a new email are two entries over one state, given different things and refused for different reasons' },
];

/** The names of the operations of each module of the specification. */
function operationsByModule(): Record<string, string[]> {
  const byModule: Record<string, string[]> = {};
  for (const file of files('tests/operations/specification/*/operations/*.yml')) {
    const [module, , name] = file.split('/').slice(3);
    if (module && name) (byModule[module] ??= []).push(name.replace(/\.yml$/, ''));
  }
  return byModule;
}

const found = [
  ...files('*.md').flatMap((file) => brokenLinks(file, read(file), exists)),
  ...files('software/*.ts', 'tests/operations/*.ts').flatMap((file) => crossings(file, read(file), BOUNDARIES)),
  ...twinModules(operationsByModule(), TWINS),
];

for (const finding of found) console.error(finding);
if (found.length > 0) process.exit(1);
console.log('harness: every link leads somewhere, no import crosses a boundary, and no two modules have the same operations');
