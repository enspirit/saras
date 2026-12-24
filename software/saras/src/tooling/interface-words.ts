// The words of the interface (public/i18n), for what the server writes in a member's language without a browser: a forward a rule
// sends (decision 0154). Read from where the interface reads them, so that a word is written in one place; in the default language
// when the member's is not one the interface speaks.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const I18N = fileURLToPath(new URL('../../public/i18n', import.meta.url));
const read = (path: string): Record<string, unknown> => JSON.parse(readFileSync(`${I18N}/${path}`, 'utf8')) as Record<string, unknown>;
const DEFAULT = String(read('index.json').default ?? 'en');

/** The language of the interface a member's language is: theirs when it speaks it, by its first part; else the default. */
export const spoken = (language: string): string => ((base) => (base && existsSync(`${I18N}/${base}`) && /^[a-z]{2,3}$/.test(base) ? base : DEFAULT))(language.split('-')[0]);

/** The words of one part of the interface (`forward`, for `forward.json`), in a member's language. */
export const interfaceWords = (part: string, language: string): Record<string, string> => read(`${spoken(language)}/${part}.json`) as Record<string, string>;
