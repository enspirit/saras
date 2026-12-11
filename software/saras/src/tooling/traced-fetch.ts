// The fetch the server reaches the stand-ins of the stack with: a call made inside a span carries it to the stand-in, as the
// W3C `traceparent` header, so that the stand-in's lines join the tree of the span (decision 0062). Never to a public host:
// the identifiers of a trace are random, and they reach nobody who is not one of the stack's own components.
import type { Fetch } from './fetch.ts';
import { current } from './log.ts';

/** The names of the stack's own components on the network: the ones a trace identifier may go to. */
const OWN_COMPONENTS = new Set(['llm', 'mailhost', 'mailbox', 'localhost', '127.0.0.1']);

export const tracedFetch =
  (inner: Fetch): Fetch =>
  (input, init = {}) => {
    const here = current();
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (typeof here.trace !== 'string' || typeof here.span !== 'string' || !OWN_COMPONENTS.has(url.hostname)) return inner(input, init);
    const headers = new Headers(init.headers);
    headers.set('traceparent', `00-${here.trace}-${here.span}-01`);
    return inner(input, { ...init, headers });
  };
