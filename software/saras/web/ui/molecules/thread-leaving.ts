// A reply that is leaving, as its row of the thread says it (decision 0060): a pill that counts the
// seconds left, and a line under the row that empties as they pass. Both are given to the row
// (thread-message.ts). The count is the reader's clock's; what leaves, and when, is the server's.
// Hurried, it counts no more and says that it is leaving now; gone, it says so for a moment, long
// enough to be read before what follows (decision 0067).
import { Icon } from '../atoms/icon.ts';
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

/** What a reply that is leaving shows, and what it is told once it is no longer waited for. */
export interface ThreadLeavingParts {
  state: HTMLSpanElement;
  line: HTMLProgressElement;
  /** It is asked to leave at once: the count stops, the line is empty, and the pill says these words. */
  hurried: (said: string) => void;
  /** It left: the pill says so, solid as what is done, and the promise is kept once it was shown long enough to be read. */
  gone: (said: string) => Promise<void>;
}

/** How often the line is drawn again, and how long a row that never reached the page is waited for, in ticks. */
const [TICK_MS, PATIENCE] = [100, 50];

/** How long a reply that left is said to have, before what follows. */
const READ_MS = 900;

/** A reply asked to leave at once: its pill says so, and its line is empty. */
function hurriedIn(state: HTMLSpanElement, line: HTMLProgressElement, said: string): void {
  state.textContent = said;
  line.value = 0;
  line.classList.add('thread-message__leaving--hurried');
}

/** The pill of a reply that left, in the place of the one that counted: ticked, and no longer dashed. */
function goneIn(state: HTMLSpanElement, line: HTMLProgressElement, said: string): Promise<void> {
  state.replaceWith(h('span', { class: 'thread-message__gone', role: 'status' }, Icon('check', { size: 'small' }), ThreadState(said, 'ours')));
  line.value = 0;
  return new Promise((resolve) => setTimeout(resolve, READ_MS));
}

/** The pill and the line of a reply that is leaving. They count by themselves, and stop once their row left the page. */
export function ThreadLeaving({ until, whole, words, due }: ThreadLeavingOptions): ThreadLeavingParts {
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
  return { state, line, hurried: (said) => (clearInterval(timer), hurriedIn(state, line, said)), gone: (said) => goneIn(state, line, said) };
}
