// What saras shows when it starts and its server cannot be reached: the interface is on the device
// (../installed.ts), the emails are not, and never were (decision 0096).
import { t } from '../i18n.ts';
import { Button } from '../ui/atoms/button.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { showScreen } from './screen.ts';

/** Says that there is no connection, and offers to try again. */
export const noConnectionPage = (again: () => unknown): void =>
  showScreen(EmptyState(t('common.offlineAbout'), { icon: 'plug', title: t('common.offlineTitle'), action: Button(t('common.retry'), { variant: 'primary', icon: 'refresh-cw', onClick: () => void again() }) }));
