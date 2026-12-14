// Rules: what gives a thread its values without a member (decision 0071). The senders are the one there is, a table of lines.
import type { RuleApplied, RuleKind, SenderGiven, SenderLine, SenderSorted, SenderTakenBack } from '../../shared/rule.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** The lines of the senders the member sees. */
export const readSenders = (): Promise<SenderLine[]> => api<SenderLine[]>('GET', '/senders');
/** SortSender: what the threads a sender starts are given, from now on and now, the rule applied. */
export const sortSender = operation({ name: 'SortSender', call: (given: SenderGiven) => api<SenderSorted>('POST', '/senders', given) });
/** TakeBackSender: what SortSender did, taken back where nobody changed it since. */
export const takeBackSender = operation({ name: 'TakeBackSender', call: (id: number, taken: SenderTakenBack) => api<RuleApplied>('POST', `/senders/${id}/take-back`, taken) });
/** ForgetSender: a line taken away. */
export const forgetSender = operation({ name: 'ForgetSender', call: (id: number) => api('DELETE', `/senders/${id}`) });
/** ApplyRule: the rule gives now what it gives, to the threads it speaks of; how many it moved. */
export const applyRule = operation({ name: 'ApplyRule', call: (kind: RuleKind) => api<RuleApplied>('POST', `/rules/${kind}/apply`) });
