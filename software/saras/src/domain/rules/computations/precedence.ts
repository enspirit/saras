// Pure: which of the sorting lines a thread meets speaks, the most precise (decision 0071), and the order they are listed in, which
// shows it: of two lines one thread may meet, the one that speaks is listed first.
import { LINE_EVENTS, domainOf, kindOfPattern } from '../../../../shared/rule.ts';
import type { PatternKind } from '../../../../shared/rule.ts';
import type { Line } from './sorting-lines.ts';

const PRECISION: Record<PatternKind, number> = { address: 3, domain: 2, glob: 1 };
const precisionOf = (pattern: string | null | undefined): number => (pattern ? PRECISION[kindOfPattern(pattern)] : 0);
const precision = ({ pattern }: Line): number => precisionOf(pattern);

/**
 * How a line ranks among those a thread meets: by who it speaks of (an address, a domain, a glob, anyone), then by who it was sent to, in the
 * same way (decision 0159), then with words of the subject before without, then of newsletters before of any email, then of what a machine sent before of any, then of what a person wrote, then for the mailbox before for all, then the longer glob of either, then
 * the longer words, then the older line.
 */
const rank = (line: Line): number[] => [
  precision(line), precisionOf(line.sentTo), line.subject === null ? 0 : 1, line.newsletter ? 1 : 0, line.machine ? 1 : 0, line.person ? 1 : 0, line.files ? 1 : 0, line.mailbox === null ? 0 : 1,
  line.pattern?.length ?? 0, line.sentTo?.length ?? 0, line.subject?.length ?? 0, -line.id,
];

/** Which of two ranks comes first: the higher at the first place they differ. */
const before = (a: number[], b: number[]): number => {
  const place = a.findIndex((n, i) => n !== b[i]);
  return place === -1 ? 0 : b[place]! - a[place]!;
};

/** Of two lines a thread meets, the one that speaks first. */
export const bySpeaking = (a: Line, b: Line): number => before(rank(a), rank(b));

/** What a line is listed under among those as precise of who wrote: its domain, and the address itself. Two that differ here are met by no one thread. */
const listedUnder = ({ pattern }: Line): string => (pattern === null ? '' : `${domainOf(pattern) ?? ''} ${kindOfPattern(pattern) === 'address' ? pattern : ''}`);
const alphabetical = (a: string, b: string): number => (a === b ? 0 : a < b ? -1 : 1);

/**
 * The lines in the order they speak, those of each event together: the addresses, the domains, the globs, then anyone; the senders
 * of each by their domain, since no thread meets the lines of two; and those a thread may meet together, the one that speaks first.
 */
export const inOrder = <L extends Line>(lines: L[]): L[] => [...lines].sort((a, b) =>
  LINE_EVENTS.indexOf(a.on) - LINE_EVENTS.indexOf(b.on) || precision(b) - precision(a) || alphabetical(listedUnder(a), listedUnder(b)) || bySpeaking(a, b));
