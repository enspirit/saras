import { darkLogoMedia } from '../appearance.ts';
import type { Brand } from '../brand.ts';
import { cx, h } from '../dom.ts';

/** The product's name, or the brand's logo when it has one (with an optional variant for dark mode). */
export function BrandMark({ name, logo, logoDark }: Pick<Brand, 'name' | 'logo' | 'logoDark'>, { large = false, onDark = false }: { large?: boolean; onDark?: boolean } = {}): HTMLDivElement {
  // On a ground that is dark in both schemes, the dark variant is the one to show.
  const image = logo && (onDark
    ? h('img', { class: 'brandmark__logo', src: logoDark ?? logo, alt: name })
    : h('picture', {},
      logoDark && h('source', { srcset: logoDark, media: darkLogoMedia(), 'data-dark-logo': '' }),
      h('img', { class: 'brandmark__logo', src: logo, alt: name }),
    ));
  return h('div', { class: cx('brandmark', large && 'brandmark--large') }, image || name);
}

/** The forms a brand mark takes, the widest first: its whole name or logo, its short name when it has one, its glyph. */
const SHORTER = ['brandmark--short', 'brandmark--icon'];

/**
 * The brand mark of a line it shares: its whole name or logo, else its short name, else its glyph alone, the widest that fits
 * (`fit`, called again each time the room changes). A form missing is skipped: a brand without a short name goes from its name to its glyph.
 */
export function FittingBrandMark(brand: Pick<Brand, 'name' | 'logo' | 'logoDark' | 'shortName' | 'icon'>): { mark: HTMLDivElement; fit: () => void } {
  const mark = h('div', { class: 'brandmark brandmark--fitting', title: brand.name },
    h('span', { class: 'brandmark__full' }, BrandMark(brand)),
    brand.shortName && h('span', { class: 'brandmark__short', 'aria-hidden': 'true' }, brand.shortName),
    h('img', { class: 'brandmark__icon', src: brand.icon, alt: '', 'aria-hidden': 'true' }));
  const forms = ['', ...SHORTER.filter((form) => form !== 'brandmark--short' || brand.shortName)];
  const fit = (): void => {
    for (const form of forms) {
      mark.classList.remove(...SHORTER);
      if (form) mark.classList.add(form);
      if (mark.scrollWidth <= mark.clientWidth) return;
    }
  };
  return { mark, fit };
}
