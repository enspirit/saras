// Attributes: what an organisation wants to know of each email. One function per operation of tests/operations.
import type { Attribute, AttributeGiven } from '../../shared/attribute.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';
import { kept } from '../kept.ts';

/** Kept by the browser between pages, until the member changes a setting (../kept.ts). */
export const readAttributes: () => Promise<Attribute[]> = kept('attributes', () => api<Attribute[]>('GET', '/attributes'));
export const createAttribute = operation({ name: 'CreateAttribute', forgets: ['attributes', 'prompts'], call: (attribute: AttributeGiven) => api<Attribute>('POST', '/attributes', attribute) });
export const editAttribute = operation({ name: 'EditAttribute', forgets: ['attributes', 'prompts'], call: (key: string, attribute: AttributeGiven) => api<Attribute>('PUT', `/attributes/${key}`, attribute) });
export const deleteAttribute = operation({ name: 'DeleteAttribute', forgets: ['attributes', 'prompts'], call: (key: string) => api('DELETE', `/attributes/${key}`) });
/** SetEmailAttribute: a value by hand, or null to take it away. */
export const setEmailAttribute = operation({ name: 'SetEmailAttribute', call: (emailId: number, key: string, value: string | null) => api('PUT', `/emails/${emailId}/attributes/${key}`, { value }) });
