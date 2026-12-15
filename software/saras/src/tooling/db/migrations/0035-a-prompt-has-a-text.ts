// A prompt is a ready reply (decision 0087): beside its instructions, which may now be empty, the
// text of the reply as it should leave, which a member inserts and the AI follows as a model.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE prompts ADD COLUMN IF NOT EXISTS reply_text TEXT NOT NULL DEFAULT '';
`;

export const aPromptHasAText: Migration = { id: '0035-a-prompt-has-a-text', sql };
