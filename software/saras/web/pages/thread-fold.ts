// A long thread on its sheet: which of its emails are rows, and which stand behind their number.
// The middle of the thread folds, so that the email to answer is not under rows already read
// (decision 0055).

/** One place of the sheet: an email, as a row; or the emails folded there, behind their number. */
export type Place<E> = { email: E } | { folded: E[] };

/** A number stands for three emails at least: fewer are as short to show as to announce. */
const WORTH_A_NUMBER = 3;

/** The emails of one run, behind their number when they are enough, else each as a row. */
const placed = <E>(run: E[]): Place<E>[] => (run.length >= WORTH_A_NUMBER ? [{ folded: run }] : run.map((email) => ({ email })));

/**
 * The places of a thread's sheet, in the order of its emails. The first email shows, and so do the last two: how the thread began,
 * and where it stands. So does every email `kept` names: one unfolded, answered, or with a draft waiting. The others fold, run by run.
 */
export function placesOf<E>(emails: E[], kept: (email: E) => boolean): Place<E>[] {
  const places: Place<E>[] = [];
  let run: E[] = [];
  emails.forEach((email, at) => {
    if (at > 0 && at < emails.length - 2 && !kept(email)) return void run.push(email);
    places.push(...placed(run), { email });
    run = [];
  });
  return places;
}
