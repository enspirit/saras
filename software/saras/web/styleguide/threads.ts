// The conversation of the style guide, as its card says it: in each of its states, of one email
// or of several, in a shared mailbox among several, open, searched, ticked, chosen.
import { t } from '../i18n.ts';
import { fmtDate, fmtFull } from '../i18n/dates.ts';
import { ThreadState } from '../ui/atoms/thread-state.ts';
import type { ThreadStateIs } from '../ui/atoms/thread-state.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import { WayMark } from '../ui/atoms/way-mark.ts';
import { Card } from '../ui/molecules/card.ts';
import { ThreadCard, TickableThreadCard } from '../ui/molecules/thread-card.ts';
import type { ThreadCardEntry } from '../ui/molecules/thread-card.ts';
import { ThreadPicks } from '../ui/molecules/thread-picks.ts';

const STATES = { theirs: 'mailbox.thread.theirs', ours: 'mailbox.thread.ours', draft: 'mailbox.thread.drafting', ai: 'mailbox.thread.proposed' } as const;
/** When the sample conversation began, and when its last email was written. */
const [STARTED, LAST] = ['2026-12-04T09:30:00', '2026-12-08T14:05:00'];

/** The four states a conversation may stand in, each in words. */
export const sampleStates = (): HTMLSpanElement[] => (Object.keys(STATES) as ThreadStateIs[]).map((is) => ThreadState(t(STATES[is]), is));

/** Whose an email is: theirs, solid, then ours, hollow. */
export const sampleWays = (): HTMLSpanElement[] => [WayMark('mail', { ours: false, label: t('reading.received') }), WayMark('send', { ours: true, label: t('reading.sent') })];

/** What the card says of a conversation of three emails, in the state given: our reply the last when we wrote last. `over` says what differs. */
export function sampleEntry(is: ThreadStateIs = 'theirs', over: Partial<ThreadCardEntry> = {}): ThreadCardEntry {
  const sent = is === 'ours';
  return {
    title: t('styleguide.sample.subject'), with: 'Claire Martin', party: sent ? 'Claire Martin, Alex Morgan' : 'Claire Martin',
    state: { is, label: t(STATES[is]) },
    snippet: t(sent ? 'styleguide.sample.reply' : 'styleguide.sample.snippet'),
    dates: { last: fmtDate(LAST), title: t(sent ? 'mailbox.thread.lastSent' : 'mailbox.thread.lastReceived', { started: fmtFull(STARTED), last: fmtFull(LAST) }) },
    emails: { count: 3, label: t('mailbox.thread.count', { count: 3 }) },
    ...over,
  };
}

export const sampleThread = (is?: ThreadStateIs, over?: Partial<ThreadCardEntry>): HTMLButtonElement => ThreadCard(sampleEntry(is, over));

/** What differs of a conversation of one email: its date, and no count. */
const alone = (): Partial<ThreadCardEntry> => ({
  dates: { last: fmtDate(STARTED), title: t('mailbox.thread.oneReceived', { when: fmtFull(STARTED) }) },
  emails: undefined,
});

/** What differs of a conversation whose last email is fresh, written two hours ago: its time. */
const freshly = (is: ThreadStateIs): Partial<ThreadCardEntry> => ({ dates: { ...sampleEntry(is).dates, last: fmtDate(new Date(Date.now() - 7_200_000).toISOString()) } });

/** A conversation as a line of a list: of one email, unread, with its values; each of the four states, one of them fresh; in a mailbox among several; open; searched; ticked; and two to choose from. */
export const threadsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.threads') },
    sampleThread('theirs', { ...alone(), fresh: { label: t('since.unreadOne'), ours: false, unread: true }, tags: [ValueChip(t('attributes.color.red'), { color: 'red', small: true }), ValueChip(t('attributes.color.green'), { color: 'green', small: true })] }),
    sampleThread('theirs', { with: 'Sophie Leroy', party: 'Sophie Leroy', fresh: { label: t('since.newOf', { count: 2, total: 3 }), ours: false }, title: t('styleguide.sample.subject2'), mailbox: { label: 'contact', title: 'contact@client.example', shared: true } }),
    sampleThread('ours', { with: 'Marc Dubois', party: 'Marc Dubois, Alex Morgan', title: t('styleguide.sample.subject3'), ...freshly('ours'), fresh: { label: t('since.sentBy', { name: 'Marc' }), ours: true } }),
    sampleThread('draft', { with: 'Paul Lambert', party: 'Paul Lambert', title: t('styleguide.sample.subject2') }),
    sampleThread('ai', { faded: true }),
    sampleThread('theirs', { current: true }),
    sampleThread('theirs', { marks: ['Claire'] }),
    TickableThreadCard(sampleEntry('ai'), { checked: true, label: t('mailbox.selection.tick'), shown: true, onToggle: () => {} }),
    ThreadPicks({ label: t('reading.merge.choose'), chosen: 1, onPick: () => {}, empty: null, picks: [{ value: 1, entry: sampleEntry('theirs') }, { value: 2, entry: sampleEntry('ours') }] }),
  );
