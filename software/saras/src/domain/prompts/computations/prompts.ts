// Pure decisions about prompts.
import type { PromptAffinity } from '../../../../shared/prompt.ts';
import { accept, refuse } from '../../refusal.ts';
import { affinityGiven } from './prompt-affinity.ts';
import type { Verdict } from '../../refusal.ts';

export interface PromptContent {
  name: string;
  /** When to use it: what members read to choose. */
  description: string;
  /** The instructions given to the LLM; empty when the text says enough. */
  systemPrompt: string;
  /** The reply as it should leave, its blanks in square brackets; empty when the AI writes it all. */
  text: string;
  /** The emails it suits, by their attributes. */
  affinity: PromptAffinity;
}

const clipped = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** What an administrator gives to make or change a prompt. */
export type PromptGiven = { name?: unknown; description?: unknown; systemPrompt?: unknown; text?: unknown; affinity?: unknown };

/** ReqPre of CreatePrompt and EditPrompt: a prompt has a name, and a text or instructions. What is given is trimmed and capped. */
export function promptContent(given: PromptGiven): Verdict<PromptContent> {
  const content = { name: clipped(given.name, 120), description: clipped(given.description, 500), systemPrompt: clipped(given.systemPrompt, 20_000), text: clipped(given.text, 20_000), affinity: affinityGiven(given.affinity) };
  return content.name && (content.systemPrompt || content.text) ? accept(content) : refuse('invalid', 'prompts.incomplete');
}
