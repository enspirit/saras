// Words that change as time goes by, such as *2 h ago*: one clock for the whole page, that says them
// again every minute, and lets go of each once it left the page (or never joined it, after a while).

const MINUTE = 60_000;
/** How many turns a text is waited for before it is taken as never shown. */
const PATIENCE = 2;

interface Ticking {
  node: Text;
  words: () => string;
  seen: boolean;
  waited: number;
}

const ticking = new Set<Ticking>();
let clock: ReturnType<typeof setInterval> | undefined;

/** Says each text again; lets go of the ones that are gone, and of the clock once none is left. */
function turn(): void {
  for (const one of ticking) {
    one.seen ||= one.node.isConnected;
    if (one.seen ? !one.node.isConnected : ++one.waited > PATIENCE) ticking.delete(one);
    else one.node.data = one.words();
  }
  if (!ticking.size) clock = clearInterval(clock) as undefined;
}

/** A text that says its words now, and again every minute for as long as it is on the page. */
export function Ticking(words: () => string): Text {
  const node = document.createTextNode(words());
  ticking.add({ node, words, seen: false, waited: 0 });
  clock ??= setInterval(turn, MINUTE);
  return node;
}
