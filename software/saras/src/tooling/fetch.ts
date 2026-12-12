/** The fetch this server reaches other hosts with: replaced in tests. */
export type Fetch = typeof fetch;

/** How long the host of a mailbox has to answer a call: one that carries the files of a message is given that long too. */
export const A_HOST_ANSWERS_WITHIN_MS = 120_000;

/**
 * A fetch that gives up on a host that does not answer in time: what is being handed over is held by its key meanwhile,
 * and a host that says nothing would keep it leaving for ever. A call that says when it gives up keeps its own say.
 */
export const withinTime =
  (inner: Fetch, ms = A_HOST_ANSWERS_WITHIN_MS): Fetch =>
  (input, init = {}) =>
    inner(input, { ...init, signal: init.signal ?? AbortSignal.timeout(ms) });
