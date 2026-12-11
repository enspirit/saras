// Boards: named views of threads. One function per operation of tests/operations, and what they show.
import type { Board, BoardFilter, BoardGiven, FilterTried, ThreadsOfBoard } from '../../shared/board.ts';
import type { ThreadsOfBox } from '../../shared/email.ts';
import { api } from '../api.ts';

export const readBoards = (): Promise<Board[]> => api<Board[]>('GET', '/boards');
/** A board with the threads it shows. */
export const readBoard = (id: number, search = ''): Promise<ThreadsOfBoard> => api<ThreadsOfBoard>('GET', `/boards/${id}/threads${search ? `?search=${encodeURIComponent(search)}` : ''}`);
/** What a filter would show, before any board keeps it. */
export const tryFilter = (filter: BoardFilter): Promise<FilterTried> => api<FilterTried>('POST', '/boards/try', { filter });
/** The process as filtered: the threads of each step that the filter keeps, and how many each step holds of them. */
export const readProcess = (filter: BoardFilter): Promise<ThreadsOfBox> => api<ThreadsOfBox>('POST', '/boards/process', { filter });
export const createBoard = (board: BoardGiven): Promise<Board> => api<Board>('POST', '/boards', board);
export const editBoard = (id: number, board: BoardGiven): Promise<Board> => api<Board>('PUT', `/boards/${id}`, board);
export const deleteBoard = (id: number): Promise<unknown> => api('DELETE', `/boards/${id}`);
/** ArrangeBoards: the boards of the member's menu, in the order they want them. */
export const arrangeBoards = (boards: number[]): Promise<unknown> => api('PUT', '/boards/order', { boards });
