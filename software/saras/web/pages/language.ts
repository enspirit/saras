// Choosing the language of the interface.

import { language, languages, setLanguage, t } from '../i18n.ts';
import type { Child } from '../ui/dom.ts';
import { Choices } from '../ui/molecules/choices.ts';
import { Field } from '../ui/molecules/field.ts';
import { Segmented } from '../ui/molecules/segmented.ts';

/** Radios on one line, when there is more than one language to choose from. Choosing one reloads the page in it. */
export function LanguagePicker(): Child {
  if (languages().length < 2) return null;
  return Choices({
    legend: t('settings.language'),
    name: 'language',
    inline: true,
    value: language(),
    options: languages().map((l) => ({ value: l.tag, title: l.name })),
    onChange: setLanguage,
  }).element;
}

/** The same choice as a switch, for the screens before sign-in: each language is one press away. */
export function LanguageSwitch(): Child {
  if (languages().length < 2) return null;
  return Segmented(languages().map((l) => ({ value: l.tag, label: l.name, lang: l.tag })), { current: language(), label: t('settings.language'), onChoose: setLanguage });
}
