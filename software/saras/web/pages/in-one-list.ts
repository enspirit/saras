// Pure: the threads of every step, as the process tells them a step at a time (the most recent of each),
// in one list ordered as a list is: by when somebody else last wrote, the most recent first. A step told
// in part leaves out threads older than its last one told: the list stops there, so that it shows no gap.

import type { ThreadSummary } from '../../shared/email.ts';
import type { StepKey } from '../../shared/workflow.ts';

/** How many threads stand in each step, as the process tells it. */
type Counts = Partial<Record<StepKey, number>>;

/** Whether one thread comes before another in a list: dated later, or, dated alike, of a greater id, as the server orders them. */
const before = (one: ThreadSummary, other: ThreadSummary): number => other.date.localeCompare(one.date) || other.id - one.id;

/** The last thread told of each step that stands with more threads than were told. */
function lastOfStepsCut(threads: ThreadSummary[], counts: Counts): ThreadSummary[] {
  const steps = [...new Set(threads.map((e) => e.status))];
  return steps.flatMap((step) => {
    const ofStep = threads.filter((e) => e.status === step);
    return (counts[step] ?? 0) > ofStep.length ? ofStep.toSorted(before).slice(-1) : [];
  });
}

/** The threads in one list, the most recent first, down to the earliest of them where no step told in part leaves one out. */
export function inOneList(threads: ThreadSummary[], counts: Counts): ThreadSummary[] {
  const sorted = threads.toSorted(before);
  const stop = lastOfStepsCut(threads, counts).toSorted(before).at(0);
  return stop ? sorted.slice(0, sorted.indexOf(stop) + 1) : sorted;
}
