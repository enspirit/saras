// ApplyFurnishing — an administrator furnishes the organisation as was proposed to them: the workflow its threads are
// shown in, the attributes it lacks of those asked, named in their language, and the rules asked, as sorting lines for every
// mailbox, the shared boards that follow from them (decision 0144), and a ready reply per category asked (decision 0137). One transaction: an organisation is never left half furnished.
import type { AttributeGiven } from '../../../shared/attribute.ts';
import type { FurnishedAttribute, FurnishedReply, FurnishedRule } from '../../../shared/furnishing.ts';
import type { Sql } from '../../tooling/db.ts';
import { furnishedAttribute } from '../attributes/first-attributes.ts';
import { isAdministrator } from '../access/computations/access.ts';
import { furnishingGiven } from './computations/settings.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization, noteFurnished } from '../access/state/settings.ts';
import { addAttribute, attributesOf } from '../attributes/state/attributes.ts';
import { firstBoards } from '../boards/first-board.ts';
import { addBoard, boardsSeenBy } from '../boards/state/boards.ts';
import { promptContent } from '../prompts/computations/prompts.ts';
import { firstPrompt } from '../prompts/first-prompts.ts';
import { addPrompt, promptNamesOf } from '../prompts/state/prompts.ts';
import { mayBeConditions, mayGive } from '../rules/computations/sorting-lines.ts';
import { firstLines } from '../rules/first-lines.ts';
import { keepLine } from '../rules/state/sorting-lines.ts';
import type { Actor } from '../world.ts';

/** Adds those of the attributes the organisation has none of under that name. */
async function addLacking(db: Sql, actor: Actor, asked: AttributeGiven[]): Promise<void> {
  const named = new Set((await attributesOf(db, actor.organization)).map(({ name }) => name));
  for (const attribute of asked) if (!named.has(attribute.name)) await addAttribute(db, actor.organization.id, attribute);
}

/** Keeps the lines of the rules asked, each as WriteSortingLine would: the line of these conditions is written once, however often it is asked. */
async function keepRules(db: Sql, actor: Actor, rules: FurnishedRule[]): Promise<void> {
  const attributes = await attributesOf(db, actor.organization);
  const type = attributes.find(({ name }) => name === furnishedAttribute('type', actor.member.language).name);
  for (const given of firstLines(rules, type)) {
    const said = accepted(mayBeConditions(given));
    await keepLine(db, actor, { ...said, having: null, mailbox: null, gives: accepted(mayGive(given.gives, attributes, said.on)) });
  }
}

/**
 * Makes the boards of the furnishing (first-board.ts), but those whose name a board the organisation shares bears already. A board
 * splits by what has two values at least: who takes an email says nothing in an organisation of one member, and the category, when
 * asked, is then what it splits by.
 */
async function addBoards(db: Sql, actor: Actor, asked: FurnishedAttribute[], split: FurnishedAttribute | null): Promise<void> {
  const attributes = await attributesOf(db, actor.organization);
  const named = (one: FurnishedAttribute) => attributes.find(({ name }) => name === furnishedAttribute(one, actor.member.language).name);
  const splits = (split ? [split, 'category' as const] : []).filter((one) => asked.includes(one)).map(named).find((one) => one && one.values.length > 1);
  const shared = new Set((await boardsSeenBy(db, actor)).filter((kept) => kept.shared).map((kept) => kept.name));
  for (const board of firstBoards(asked.includes('type') ? named('type') : undefined, splits, actor.member.language)) if (!shared.has(board.name)) await addBoard(db, actor, board);
}

/** Adds the ready reply of each category asked, unless the organisation has a prompt of that name; the general one it has already. */
async function addReplies(db: Sql, actor: Actor, replies: FurnishedReply[]): Promise<void> {
  const category = (await attributesOf(db, actor.organization)).find(({ name }) => name === furnishedAttribute('category', actor.member.language).name);
  const named = new Set(await promptNamesOf(db, actor.organization.id));
  for (const reply of replies) {
    const content = reply === 'general' ? undefined : accepted(promptContent(firstPrompt(reply, actor.member.language, category)));
    if (content && !named.has(content.name)) await addPrompt(db, actor.organization.id, actor.member.id, content);
  }
}

export const applyFurnishing = operation({
  name: 'ApplyFurnishing',
  call: async ({ db }, actor: Actor, given: Record<string, unknown>): Promise<void> => {
    accepted(isAdministrator(actor));
    const { workflow, attributes, rules, split, replies } = accepted(furnishingGiven(given));
    await keepOfOrganization(db, actor.organization.id, 'workflow', workflow);
    await addLacking(db, actor, attributes.map((one) => furnishedAttribute(one, actor.member.language)));
    await keepRules(db, actor, rules);
    await addBoards(db, actor, attributes, split);
    await addReplies(db, actor, replies);
    await noteFurnished(db, actor.organization.id, true);
  },
});
