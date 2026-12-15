// Boards: named views of threads. One function per operation of tests/operations, and what they show.
import type { Board, BoardFilter, BoardGiven, BoardsAsked, FilterTried } from '../../shared/board.ts';
import type { ThreadsOfBox } from '../../shared/email.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

export const readBoards = (since: BoardsAsked = {}): Promise<Board[]> => api<Board[]>('GET', `/boards?${new URLSearchParams(Object.entries(since).map(([name, value]) => [name, String(value)]))}`.replace(/\?$/, ''));
/** What a filter would show, before any board keeps it. */
export const tryFilter = (filter: BoardFilter): Promise<FilterTried> => api<FilterTried>('POST', '/boards/try', { filter });
/** The process as filtered: the threads of each step that the filter keeps, and how many each step holds of them. */
/** The process as filtered; since a moment, with what changed in it. */
/** `ofMenu`: the moment the steps of the menu are counted from, when it is not that of the threads. */
export const readProcess = (filter: BoardFilter, since?: Date, search = '', ofMenu?: Date): Promise<ThreadsOfBox> =>
  api<ThreadsOfBox>('POST', '/boards/process', { filter, ...(since ? { changedSince: since.toISOString() } : {}), ...(ofMenu ? { stepsChangedSince: ofMenu.toISOString() } : {}), ...(search ? { search } : {}) });
export const createBoard = operation({ name: 'CreateBoard', call: (board: BoardGiven) => api<Board>('POST', '/boards', board) });
export const editBoard = operation({ name: 'EditBoard', call: (id: number, board: BoardGiven) => api<Board>('PUT', `/boards/${id}`, board) });
export const deleteBoard = operation({ name: 'DeleteBoard', call: (id: number) => api('DELETE', `/boards/${id}`) });
/** ArrangeBoards: the boards of the member's menu, in the order they want them. */
export const arrangeBoards = operation({ name: 'ArrangeBoards', call: (boards: number[]) => api('PUT', '/boards/order', { boards }) });
