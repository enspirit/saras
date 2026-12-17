// Light or dark: the system's, unless the user chose one on this device. public/appearance.js
// applies the stored choice before the page is drawn; this module changes it. Beside the tiers, like brand.ts.

export type Appearance = 'system' | 'light' | 'dark';

/** Also read by public/appearance.js: keep both in step. */
const STORAGE_KEY = 'saras.appearance';

/** The choice kept on this device, `system` when there is none. */
export function appearance(): Appearance {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage may be unavailable (private mode): the system decides.
  }
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

/** A brand may force one scheme in its theme.css; then the user has nothing to choose. */
export const brandLetsChoose = (): boolean =>
  getComputedStyle(document.documentElement).getPropertyValue('--brand-color-scheme').trim() === 'light dark';

/** When the dark variant of the logo is to be shown, as a media query. */
export function darkLogoMedia(): string {
  const chosen = brandLetsChoose() ? appearance() : 'system';
  return chosen === 'system' ? '(prefers-color-scheme: dark)' : chosen === 'dark' ? 'all' : 'not all';
}

/**
 * Tells the browser the colour of the page, which it gives to what surrounds it: the status bar of a
 * phone, the title bar of the application once installed. Read from the page, since colours are written in the tokens only.
 */
export function colourTheBrowser(): void {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).backgroundColor);
}

/** Says it now, and again when the system goes from light to dark. */
export function followTheColourOfThePage(): void {
  colourTheBrowser();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colourTheBrowser);
}

/** Remembers the choice and applies it at once, logos included. */
export function setAppearance(chosen: Appearance): void {
  try {
    if (chosen === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, chosen);
  } catch {
    // Without storage the choice holds until the page is left.
  }
  if (chosen === 'system') delete document.documentElement.dataset.appearance;
  else document.documentElement.dataset.appearance = chosen;
  for (const source of document.querySelectorAll<HTMLSourceElement>('source[data-dark-logo]')) source.media = darkLogoMedia();
  colourTheBrowser();
}
