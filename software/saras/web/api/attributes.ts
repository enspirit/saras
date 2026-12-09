// Attributes: what an organisation wants to know of each email. One function per operation of tests/operations.
import type { Attribute, AttributeGiven } from '../../shared/attribute.ts';
import { api } from '../api.ts';

export const readAttributes = (): Promise<Attribute[]> => api<Attribute[]>('GET', '/attributes');
export const createAttribute = (attribute: AttributeGiven): Promise<Attribute> => api<Attribute>('POST', '/attributes', attribute);
export const editAttribute = (key: string, attribute: AttributeGiven): Promise<Attribute> => api<Attribute>('PUT', `/attributes/${key}`, attribute);
export const deleteAttribute = (key: string): Promise<unknown> => api('DELETE', `/attributes/${key}`);
/** SetEmailAttribute: a value by hand, or null to take it away. */
export const setEmailAttribute = (emailId: number, key: string, value: string | null): Promise<unknown> => api('PUT', `/emails/${emailId}/attributes/${key}`, { value });
