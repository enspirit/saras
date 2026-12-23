// State: the attributes an organisation gives its emails.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute, AttributeGiven, AttributeValue } from '../../../../shared/attribute.ts';
import type { Sql } from '../../../tooling/db.ts';
import { STATUS_VALUES, attributeTold, inColorsKept, valuesKeyed } from '../computations/attributes.ts';
import type { ValueKept } from '../computations/attributes.ts';
import type { OrganizationRow } from '../../model/organization.ts';
import { Refusal } from '../../refusal.ts';

/** An attribute as it is kept. `key` is null for one of the organisation's own: its number names it. */
interface AttributeRow {
  id: number;
  key: string | null;
  name: string;
  kind: 'choice' | 'member';
  values_json: string;
}

const rowsOf = (db: Sql, organizationId: number): Promise<AttributeRow[]> => db.query<AttributeRow>('SELECT * FROM attributes WHERE org_id = $1 ORDER BY id', [organizationId]);

/**
 * The members of an organisation as the values of a "member" attribute: their number, and what the other members see them by, which is
 * the name they gave, or their address when they gave none.
 */
const membersAsValues = (db: Sql, organizationId: number): Promise<AttributeValue[]> =>
  db.query<AttributeValue>(
    `SELECT u.id::text AS key, COALESCE(NULLIF(btrim(u.name), ''), u.email) AS label FROM users u JOIN memberships m ON m.user_id = u.id WHERE m.org_id = $1 ORDER BY u.id`,
    [organizationId],
  );

/** "Stands in": the steps of the workflow, in the colours the organisation gave them. */
const status = (kept: AttributeRow | undefined): Attribute => ({ key: STATUS, name: 'Stands in', kind: 'choice', values: inColorsKept(STATUS_VALUES, kept?.values_json), system: true });

/** Every attribute of an organisation: where an email stands, then its own, in the order they were made. */
export async function attributesOf(db: Sql, organization: OrganizationRow): Promise<Attribute[]> {
  const rows = await rowsOf(db, organization.id);
  const members = rows.some((row) => row.kind === 'member') ? await membersAsValues(db, organization.id) : [];
  const made = rows.filter((row) => !row.key).map((row) => attributeTold({ ...row, key: String(row.id), values_json: row.kind === 'member' ? JSON.stringify(members) : row.values_json }));
  return [status(rows.find((row) => row.key === STATUS)), ...made];
}

/** The attribute with this key; refused as not found otherwise. */
export async function attributeOf(db: Sql, organization: OrganizationRow, key: unknown): Promise<Attribute> {
  const attribute = (await attributesOf(db, organization)).find((a) => a.key === String(key));
  if (!attribute) throw new Refusal('notFound', 'attributes.notFound');
  return attribute;
}

export async function addAttribute(db: Sql, organizationId: number, { name, kind, values }: AttributeGiven): Promise<string> {
  const added = await db.one<{ id: number }>('INSERT INTO attributes (org_id, name, kind, values_json) VALUES ($1, $2, $3, $4) RETURNING id', [organizationId, name, kind, JSON.stringify(valuesKeyed([], values))]);
  return String(added!.id);
}

/** The values one of the organisation's own keeps, those gone among them; none for a key it does not have. */
export async function valuesKeptOf(db: Sql, organizationId: number, key: string): Promise<ValueKept[]> {
  const row = await db.one<{ values_json: string }>('SELECT values_json FROM attributes WHERE org_id = $1 AND id = $2 AND key IS NULL', [organizationId, Number(key) || 0]);
  return JSON.parse(row?.values_json || '[]') as ValueKept[];
}

/** One of the organisation's own, with this name and these values: each keeps its key (decision 0152). */
export async function changeAttribute(db: Sql, organizationId: number, key: string, { name, kind, values }: AttributeGiven): Promise<void> {
  const kept = valuesKeyed(await valuesKeptOf(db, organizationId, key), values);
  await db.run('UPDATE attributes SET name = $1, kind = $2, values_json = $3 WHERE org_id = $4 AND id = $5 AND key IS NULL', [name, kind, JSON.stringify(kept), organizationId, Number(key) || 0]);
}

/** What is kept of the pre-configured attribute: the colour of each of its values. */
export async function keepSystemAttribute(db: Sql, organizationId: number, { key, values }: Pick<Attribute, 'key' | 'values'>): Promise<void> {
  const colors = JSON.stringify(values.map(({ key, color }) => ({ key, color })));
  await db.run(
    `INSERT INTO attributes (org_id, key, name, kind, values_json) VALUES ($1, $2, $2, 'choice', $3)
     ON CONFLICT (org_id, key) WHERE key IS NOT NULL DO UPDATE SET values_json = excluded.values_json`,
    [organizationId, key, colors],
  );
}

/** Forgets one of the organisation's own attributes. The values emails had for it are left behind, unseen. */
export const forgetAttribute = async (db: Sql, organizationId: number, key: string): Promise<void> =>
  void (await db.run('DELETE FROM attributes WHERE org_id = $1 AND id = $2 AND key IS NULL', [organizationId, Number(key) || 0]));

/** Forgets every attribute of an organisation, and the colours it gave the steps: it has those one that starts has. */
export const forgetAttributes = async (db: Sql, organizationId: number): Promise<void> => void (await db.run('DELETE FROM attributes WHERE org_id = $1', [organizationId]));
