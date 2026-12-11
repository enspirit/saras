// Rules: what gives a thread its values without a member (decision 0071). The senders are the one there is, a table of lines.
import type { SenderGiven, SenderLine } from '../../shared/rule.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** The lines of the senders the member sees. */
export const readSenders = (): Promise<SenderLine[]> => api<SenderLine[]>('GET', '/senders');
/** SortSender: what the threads a sender starts are given from the next fetch on. */
export const sortSender = operation({ name: 'SortSender', call: (given: SenderGiven) => api<SenderLine>('POST', '/senders', given) });
/** ForgetSender: a line taken away. */
export const forgetSender = operation({ name: 'ForgetSender', call: (id: number) => api('DELETE', `/senders/${id}`) });
