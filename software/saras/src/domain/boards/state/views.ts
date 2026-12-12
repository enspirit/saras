// State: the emails of a view (a board, a box or every box, as searched) and of a selection, as
// conditions on the emails a member may see, and the threads of a view as a list shows them. Parameters $1 and $2 are the
// organisation and the member; a view's own are numbered from $3.
import type { BoardFilter } from '../../../../shared/board.ts';
import type { Selection, ThreadSummary, View } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { conditionsOf } from '../computations/boards.ts';
import { both } from '../../emails/computations/conditions.ts';
import { received } from '../../emails/computations/sides.ts';
import type { Conditions } from '../../emails/computations/conditions.ts';
import { boxConditions, searchConditions } from '../../emails/computations/search.ts';
import { threadSummaries } from '../../emails/state/threads.ts';
import type { Actor } from '../../world.ts';
import { boardFor } from './boards.ts';

/** The conditions of a board, which must be one the member sees, then of what is searched in it. */
async function boardConditions(db: Sql, actor: Actor, boardId: number, search: string): Promise<Conditions> {
  const own = conditionsOf(JSON.parse((await boardFor(db, actor, boardId)).filter_json) as BoardFilter, 3);
  return both(own, searchConditions(search, 3 + own.params.length));
}

/** The conditions of a view: of its board, or of its box; then of what is searched. A view is of the emails received, whichever it is. */
export const viewConditions = async (db: Sql, actor: Actor, view: View): Promise<Conditions> =>
  view.board ? boardConditions(db, actor, view.board, view.search ?? '') : received(boxConditions(view));

/** The conditions of a selection: the emails ticked, or all of a view. */
export const selectionConditions = async (db: Sql, actor: Actor, selection: Selection): Promise<Conditions> =>
  'ids' in selection ? { sql: ['e.id = ANY($3)'], params: [selection.ids] } : viewConditions(db, actor, selection.all);

/** The 200 most recent threads holding an email of a view. */
export const threadsOfView = async (db: Sql, actor: Actor, view: View): Promise<ThreadSummary[]> =>
  threadSummaries(db, actor, await viewConditions(db, actor, view));
