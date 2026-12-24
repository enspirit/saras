import { Button } from '../atoms/button.ts';
import type { Child } from '../dom.ts';
import { infoDialog } from './dialog.ts';

export interface HelpOptions {
  /** The question it answers: the name of the button, and the title of its dialog. */
  title: string;
  /** The answer, which the screen itself does not say. */
  text: Child;
  closeLabel: string;
}

/** Help where it is needed: a question mark beside the words it explains, which opens the explanation in a dialog (decision 0158). */
export const HelpButton = ({ title, text, closeLabel }: HelpOptions): HTMLButtonElement =>
  Button(title, { variant: 'ghost', icon: 'circle-question-mark', iconOnly: true, opens: 'dialog', onClick: () => void infoDialog({ title, text, closeLabel }) });
