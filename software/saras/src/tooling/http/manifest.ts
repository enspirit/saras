// What a browser is told when a person installs saras on a device: its name, its icons, how it
// opens. It is said from the brand folder, so that an installation is installed under its own name
// (decision 0101).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** What the manifest takes of a brand: its `brand.json`, and the colour of its page. */
export interface BrandSaid {
  name?: string;
  /** A name of a dozen letters at most, for under the icon: the name, when none is given. */
  shortName?: string;
  /** The ground of the page in its theme, which the device shows while the application starts. */
  canvas?: string;
}

/** The icons of a brand folder, by the names they have there. What a brand lacks is the default brand's. */
const ICONS = [
  { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: '/brand/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];

/** The manifest of an installation: it opens on the application, in a window of its own, and holds every address of it. */
export function manifestOf({ name = 'saras', shortName, canvas }: BrandSaid): Record<string, unknown> {
  const colours = canvas ? { background_color: canvas, theme_color: canvas } : {};
  return { name, short_name: shortName || name, id: '/', start_url: '/', scope: '/', display: 'standalone', ...colours, icons: ICONS };
}

/** The colour a theme gives the page: a plain one only, since a device reads no variable. */
export const canvasOf = (theme: string): string | undefined => theme.replace(/\/\*[\s\S]*?\*\//g, '').match(/--brand-canvas\s*:\s*(#[0-9a-f]{3,8})\s*;/i)?.[1];

/** A file of the brand: the company's when its folder has it, the default brand's otherwise. Nothing, when neither can be read. */
function brandFile(folders: string[], name: string): string {
  const path = folders.map((folder) => join(folder, name)).find((file) => existsSync(file));
  return path ? readFileSync(path, 'utf8') : '';
}

/** What the brand folders say, the company's first: read at each request, as its other files are. */
export function brandSaid(folders: string[]): BrandSaid {
  const said = (() => {
    try {
      return JSON.parse(brandFile(folders, 'brand.json') || '{}') as BrandSaid;
    } catch {
      return {};
    }
  })();
  const canvas = folders.map((folder) => canvasOf(brandFile([folder], 'theme.css'))).find(Boolean);
  return { name: typeof said.name === 'string' ? said.name : undefined, shortName: typeof said.shortName === 'string' ? said.shortName : undefined, canvas };
}
