// State: the prompts of an organisation.
import type { Prompt, PromptAffinity } from '../../../../shared/prompt.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { PromptRow } from '../../model/prompt.ts';
import { Refusal } from '../../refusal.ts';

/** The organisation's prompt with this number; refused as not found otherwise. */
export async function promptOf(db: Sql, organizationId: number, id: unknown): Promise<PromptRow> {
  const prompt = Number.isInteger(Number(id)) ? await db.one<PromptRow>('SELECT * FROM prompts WHERE id = $1 AND org_id = $2', [Number(id), organizationId]) : undefined;
  if (!prompt) throw new Refusal('notFound', 'prompts.notFound');
  return prompt;
}

export const promptsOf = (db: Sql, organizationId: number): Promise<PromptRow[]> => db.query<PromptRow>('SELECT * FROM prompts WHERE org_id = $1 ORDER BY id', [organizationId]);

/** The organisation's prompts with the emails each suits, in the order of the list: what choosing the one that suits an email needs. */
export const promptsWithAffinity = async (db: Sql, organizationId: number): Promise<(PromptRow & { affinity: PromptAffinity })[]> =>
  (await promptsOf(db, organizationId)).map((prompt) => ({ ...prompt, affinity: JSON.parse(prompt.affinity_json) }));

/** What a prompt says: its name, what it is for, its instructions, its text and the emails it suits. */
export interface PromptContent {
  name: string;
  description: string;
  systemPrompt: string;
  text: string;
  affinity: PromptAffinity;
}

/** Adds a prompt to an organisation, created by this member; returns its number. */
export async function addPrompt(db: Sql, organizationId: number, memberId: number, content: PromptContent): Promise<number> {
  const values = [organizationId, memberId, content.name, content.description, content.systemPrompt, content.text, JSON.stringify(content.affinity)];
  const created = await db.one<{ id: number }>('INSERT INTO prompts (org_id, user_id, name, description, system_prompt, reply_text, affinity_json) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id', values);
  return created!.id;
}

export const changePrompt = async (db: Sql, promptId: number, content: PromptContent): Promise<void> =>
  void (await db.run('UPDATE prompts SET name = $1, description = $2, system_prompt = $3, reply_text = $4, affinity_json = $5 WHERE id = $6', [content.name, content.description, content.systemPrompt, content.text, JSON.stringify(content.affinity), promptId]));

export const forgetPrompt = async (db: Sql, promptId: number): Promise<void> => void (await db.run('DELETE FROM prompts WHERE id = $1', [promptId]));

/** A prompt as it is read from where it is kept: the emails it suits still as JSON. */
export type PromptKept = Omit<Prompt, 'affinity'> & { affinity_json: string };

/** Members pick a prompt by name and purpose, and insert its text; its instructions stay with the administrators. */
export const promptsAsMembersSeeThem = (db: Sql, organizationId: number): Promise<PromptKept[]> =>
  db.query<PromptKept>('SELECT id, name, description, reply_text AS text, affinity_json FROM prompts WHERE org_id = $1 ORDER BY id', [organizationId]);

/** Administrators also see the instructions, and how often each prompt was used and its proposal edited. */
export const promptsAsAdministratorsSeeThem = (db: Sql, organizationId: number): Promise<PromptKept[]> =>
  db.query<PromptKept>(
    `SELECT p.id, p.name, p.description, p.reply_text AS text, p.affinity_json, p.system_prompt AS "systemPrompt",
            (SELECT count(*)::int FROM replies r WHERE r.prompt_id = p.id) AS used,
            (SELECT count(*)::int FROM replies r WHERE r.prompt_id = p.id AND r.was_edited) AS edited
     FROM prompts p WHERE p.org_id = $1 ORDER BY p.id`,
    [organizationId],
  );

/** The names of the organisation's prompts. */
export const promptNamesOf = async (db: Sql, organizationId: number): Promise<string[]> =>
  (await db.query<{ name: string }>('SELECT name FROM prompts WHERE org_id = $1', [organizationId])).map((prompt) => prompt.name);

/** Forgets every prompt of an organisation: what was written with one stays, and names it no more. */
export const forgetPrompts = async (db: Sql, organizationId: number): Promise<void> => void (await db.run('DELETE FROM prompts WHERE org_id = $1', [organizationId]));
