// Prompts: the organisation's ways of replying, the ready-made ones, and what members corrected.
// One function per operation of tests/operations.
import type { Prompt, PromptAffinity, ReadyMadePrompt } from '../../shared/prompt.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';
import { kept } from '../kept.ts';

/** What a prompt is made of, as its form sends it. */
export interface PromptContent {
  name: string;
  description: string;
  systemPrompt: string;
  /** The reply as it should leave, its blanks in square brackets; empty when the AI writes it all. */
  text: string;
  /** The emails it suits: values by the key of an attribute. */
  affinity: PromptAffinity;
}

/** Kept by the browser between pages, until the member changes a setting (../kept.ts). */
export const readPrompts: () => Promise<Prompt[]> = kept('prompts', () => api<Prompt[]>('GET', '/prompts'));
export const readPromptTemplates = (): Promise<ReadyMadePrompt[]> => api<ReadyMadePrompt[]>('GET', '/prompts/ready-made');
/** What members changed in the proposals written with this prompt, and why. */
export const createPrompt = operation({ name: 'CreatePrompt', forgets: ['prompts'], call: (prompt: PromptContent) => api('POST', '/prompts', prompt) });
export const addReadyMadePrompt = operation({ name: 'AddReadyMadePrompt', forgets: ['prompts'], call: (template: ReadyMadePrompt) => api('POST', '/prompts', template) });
export const editPrompt = operation({ name: 'EditPrompt', forgets: ['prompts'], call: (id: number, prompt: PromptContent) => api('PUT', `/prompts/${id}`, prompt) });
export const deletePrompt = operation({ name: 'DeletePrompt', forgets: ['prompts'], call: (id: number) => api('DELETE', `/prompts/${id}`) });
