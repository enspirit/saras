// ReadRulesOfEmail — observation: the sorting lines that gave the conversation of an email what it holds, how that is known, and the
// headers of the email that started it, which is what a line on a conversation that starts read (decision 0156).
import type { RuleKind } from '../../../shared/rule.ts';
import type { RulesOfEmail } from '../../../shared/rules-of-email.ts';
import { headersKept } from '../emails/computations/headers.ts';
import { emailFor, firstEmailOf } from '../emails/state/emails.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { rulesOf } from './computations/rules-of-email.ts';
import { managesLine } from './computations/sorting-lines.ts';
import { linesSeenBy } from './state/sorting-lines.ts';

export const readRulesOfEmail = operation({
  name: 'ReadRulesOfEmail',
  call: async ({ db }, actor: Actor, id: unknown): Promise<RulesOfEmail> => {
    const row = await emailFor<{ lines_json: string }>(db, actor, id, 't.lines_json');
    const held = { status: row.status, statusRule: row.status_rule as RuleKind | null, values: JSON.parse(row.attributes_json) };
    const { rules, unknown } = rulesOf(await linesSeenBy(db, actor), { ...held, lines: JSON.parse(row.lines_json) });
    return { rules: rules.map(({ line, known }) => ({ line: { ...line, canManage: managesLine(actor, line) }, known })), unknown, headers: headersKept(await firstEmailOf(db, row.thread_ref)) };
  },
});
