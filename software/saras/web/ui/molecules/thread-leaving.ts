// A reply that is leaving, as its row of the thread says it (decision 0060): a pill that counts the
// seconds left, and a line under the row that empties as they pass. Both are given to the row
// (thread-message.ts). The count is the reader's clock's; what leaves, and when, is the server's.
import { ThreadState } from '../atoms/thread-state.ts';
import { h } from '../dom.ts';

export interface ThreadLeavingOptions {
  /** When it leaves, and how long it waits in all: milliseconds, the first since the epoch. */
  until: number;
  whole: number;
  /** What the pill says with so many seconds left; with none, that it is leaving now. */
  words: (seconds: number) => string;
  /** Called once, when no time is left and the row is on the page. */
  due: () => void;
}

/** How often the line is drawn again, and how long a row that never reached the page is waited for, in ticks. */
const [TICK_MS, PATIENCE] = [100, 50];

/** The pill and the line of a reply that is leaving. They count by themselves, and stop once their row left the page. */
export function ThreadLeaving({ until, whole, words, due }: ThreadLeavingOptions): { state: HTMLSpanElement; line: HTMLProgressElement } {
  const left = (): number => Math.max(0, until - Date.now());
  const state = ThreadState(words(Math.ceil(left() / 1000)), 'draft');
  const line = h('progress', { class: 'thread-message__leaving', max: Math.max(1, whole), value: left(), 'aria-hidden': 'true' });
  let [seen, waited] = [false, 0];
  const timer = setInterval(() => {
    state.textContent = words(Math.ceil(left() / 1000));
    line.value = left();
    seen ||= state.isConnected;
    if (seen ? !state.isConnected : ++waited > PATIENCE) return clearInterval(timer);
    if (!seen || left() > 0) return;
    clearInterval(timer);
    due();
  }, TICK_MS);
  return { state, line };
}
