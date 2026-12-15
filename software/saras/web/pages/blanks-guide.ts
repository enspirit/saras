// Beside the form of a ready reply: the blanks that fill themselves, each put in the text in a click,
// and what becomes of the others (decision 0087).

import { t } from '../i18n.ts';
import { me } from '../session.ts';
import { KNOWN_BLANKS, blankIn } from './blanks.ts';
import { Button } from '../ui/atoms/button.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Facts } from '../ui/molecules/facts.ts';
import { Block } from '../ui/molecules/field.ts';
import { PartTitle } from '../ui/molecules/split-panel.ts';

/** Puts a blank where the cursor of the text is, and leaves the cursor after it. */
function putIn(text: HTMLTextAreaElement, blank: string): void {
  text.setRangeText(blank, text.selectionStart, text.selectionEnd, 'end');
  text.focus();
  text.dispatchEvent(new Event('input', { bubbles: true }));
}

/** What the part beside the form of a ready reply says of blanks, for its `text`. */
export const blanksGuide = (text: HTMLTextAreaElement): Child[] => [
  PartTitle(t('prompts.blanksKnown')),
  Block(Text({ muted: true, small: true }, t('prompts.blanksKnownHint'))),
  Facts(KNOWN_BLANKS.map((blank) => [t(blank.says), Button(blankIn(blank), { variant: 'link', size: 'small', title: t('prompts.blankPut'), onClick: () => putIn(text, blankIn(blank)) })])),
  PartTitle(t('prompts.blanksOthers')),
  Text({ muted: true, small: true }, me().organization.writing === 'never' ? t('prompts.blanksOthersNever') : t('prompts.blanksOthersHint')),
];
