// The keys a member gives AI agents, each to one board. One function per operation of tests/operations.
import type { BoardKey, BoardKeyGiven, NewBoardKey } from '../../shared/board-key.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

export const readBoardKeys = (): Promise<BoardKey[]> => api<BoardKey[]>('GET', '/board-keys');
export const createBoardKey = operation({ name: 'CreateBoardKey', call: (key: BoardKeyGiven) => api<NewBoardKey>('POST', '/board-keys', key) });
/** ConfirmBoardKey: the key opens its board as it filters now. */
export const confirmBoardKey = operation({ name: 'ConfirmBoardKey', call: (id: number) => api<BoardKey>('POST', `/board-keys/${id}/confirmation`) });
export const revokeBoardKey = operation({ name: 'RevokeBoardKey', call: (id: number) => api('DELETE', `/board-keys/${id}`) });
