// What a browser is told to install saras (src/tooling/http/manifest.ts): said from the brand folder.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { brandSaid, canvasOf, manifestOf } from '../../src/tooling/http/manifest.ts';

const folder = (path: string): string => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const DEFAULT = folder('public/brand');

test('the manifest opens the application in a window of its own, under the name of the brand', () => {
  const manifest = manifestOf({ name: 'Klaro Inbox', canvas: '#f6f5f1' });
  assert.deepEqual({ ...manifest, icons: undefined }, { name: 'Klaro Inbox', short_name: 'Klaro Inbox', id: '/', start_url: '/', scope: '/', display: 'standalone', background_color: '#f6f5f1', theme_color: '#f6f5f1', icons: undefined });
  assert.equal(manifestOf({ name: 'Courrier Dupont', shortName: 'Courrier' }).short_name, 'Courrier');
  assert.equal(manifestOf({}).name, 'saras');
  assert.ok(!('background_color' in manifestOf({})), 'no colour is said when the theme gives none a device reads');
});

test('the colour of the page is read from a theme when it is a plain one', () => {
  const cases: [string, string | undefined][] = [
    [':root { --brand-canvas: #f6f5f1; }', '#f6f5f1'],
    [':root { --brand-accent: #123456; --brand-canvas:#FFF; --brand-canvas-dark: #000000; }', '#FFF'],
    ['/* --brand-canvas: #111111; */ :root { --brand-canvas: #222222; }', '#222222'],
    [':root { --brand-canvas: var(--other); }', undefined],
    [':root { --brand-accent: #123456; }', undefined],
  ];
  for (const [theme, expected] of cases) assert.equal(canvasOf(theme), expected, theme);
});

test('a brand folder says the name and the colour; what it lacks is the default brand\'s', () => {
  assert.deepEqual(brandSaid([DEFAULT]), { name: 'saras', shortName: undefined, canvas: '#f6f5f1' });
  const example = brandSaid([folder('brands/example'), DEFAULT]);
  assert.equal(example.name, 'Courrier Dupont');
  assert.match(example.canvas ?? '', /^#/);
  assert.deepEqual(brandSaid([folder('test/unit'), DEFAULT]), brandSaid([DEFAULT]), 'a folder that holds no brand file');
});

test('every icon the manifest names is in the default brand folder, and so is the one a phone of Apple takes', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const icons = manifestOf({}).icons as { src: string }[];
  for (const { src } of icons) assert.ok(existsSync(`${DEFAULT}/${src.replace('/brand/', '')}`), src);
  const page = readFileSync(folder('public/index.html'), 'utf8');
  assert.match(page, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.ok(icons.some(({ src }) => page.includes(`rel="apple-touch-icon" href="${src}"`)));
});
