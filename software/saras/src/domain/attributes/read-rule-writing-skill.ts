// ReadRuleWritingSkill — observation: the skill an AI agent is handed to write a rule, as the text
// of its one file. For one attribute, it names it and its values; for none, it is the general one.
import { ruleWritingSkill } from '../computations/rule-writing-skill.ts';
import { operation } from '../operation.ts';
import { attributeOf } from '../state/attributes.ts';
import type { Actor } from '../world.ts';

export const readRuleWritingSkill = operation({
  name: 'ReadRuleWritingSkill',
  call: async ({ db }, { organization }: Actor, key?: unknown): Promise<string> => ruleWritingSkill(key ? await attributeOf(db, organization, key) : null),
});
