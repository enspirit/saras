// Pure: what waits to be sent for an email a reply answers, as conditions on that email, named by its
// alias or its id: the latest reply written for it, and whether the latest proposal put forward for it,
// not set aside, was written with a prompt. A card and the switch of whose turn it is both say it from
// these, and nothing else does: the line of a thread, and the switch (search.ts).

/** How the latest reply written for email `id` stands: 'draft', 'leaving', 'sent'; none when nothing was written. */
export const replyModeOf = (id: string): string => `(SELECT r.mode FROM replies r WHERE r.email_id = ${id} ORDER BY r.id DESC LIMIT 1)`;

/** Whether the latest proposal put forward for email `id`, not set aside, was written with a prompt; none when there is none. */
export const proposedOf = (id: string): string =>
  `(SELECT COALESCE(p.action, 'prompt') = 'prompt' FROM proposals p WHERE p.email_id = ${id} AND p.set_aside_at IS NULL ORDER BY p.id DESC LIMIT 1)`;

/**
 * Whether a reply waits to be sent for email `id`, as a card says *We are drafting* or *The AI wrote a draft*: the latest reply to it is a
 * draft; or none was written yet, somebody else wrote last (`lastIsOurs` is not true), and the latest proposal for it was written with a prompt.
 */
export const waitsFor = (id: string, lastIsOurs: string): string =>
  `(COALESCE(${replyModeOf(id)} = 'draft', ${lastIsOurs} IS NOT TRUE AND ${proposedOf(id)}) IS TRUE)`;
