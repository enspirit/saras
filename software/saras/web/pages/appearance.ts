// Choosing light or dark mode, or the system's.

import { type Appearance, appearance, brandLetsChoose, setAppearance } from '../ui/appearance.ts';
import { t } from '../i18n.ts';
import type { Child } from '../ui/dom.ts';
import { Choices } from '../ui/molecules/choices.ts';

/** Three radios that apply at once, unless the brand forces one scheme. */
export function AppearancePicker(): Child {
  if (!brandLetsChoose()) return null;
  return Choices({
    legend: t('settings.appearance'),
    name: 'appearance',
    inline: true,
    value: appearance(),
    options: [
      { value: 'system', title: t('settings.appearanceSystem') },
      { value: 'light', title: t('settings.appearanceLight') },
      { value: 'dark', title: t('settings.appearanceDark') },
    ],
    onChange: (chosen) => setAppearance(chosen as Appearance),
  }).element;
}
