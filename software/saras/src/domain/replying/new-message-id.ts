// The Message-ID of a reply saras hands to a mailbox: unique, and in the domain of the mailbox's address.
import { randomUUID } from 'node:crypto';

export const newMessageId = (address: string): string => `<${randomUUID()}@${address.split('@')[1] ?? 'saras'}>`;
