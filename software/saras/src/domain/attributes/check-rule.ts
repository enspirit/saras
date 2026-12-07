// CheckRule — observation: what is wrong in a rule as it is being written, each problem with its
// place; nothing when it fits the email. An empty rule has nothing wrong yet.
import { EMAIL_FOR_RULES } from '../../../shared/attribute.ts';
import type { RuleProblem } from '../../../shared/attribute.ts';
import { foundIn } from '../../tooling/elo.ts';
import { problemTold } from '../computations/rule-problems.ts';
import { operation } from '../operation.ts';

/** Nothing of the state is read: within_call, so that no transaction is started for it at each word typed. */
export const checkRule = operation({
  name: 'CheckRule',
  transactionPolicy: 'within_call',
  call: async (_world, given: { elo?: unknown }): Promise<RuleProblem[]> => {
    const elo = String(given.elo ?? '').slice(0, 4000);
    return elo.trim() ? foundIn(elo, EMAIL_FOR_RULES).slice(0, 5).map(problemTold) : [];
  },
});
