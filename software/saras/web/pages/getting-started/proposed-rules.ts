// The rules proposed, each a sentence to tick, said with the steps as the workflow chosen names them. All three are always shown,
// what is put aside first; one the attributes ticked do not allow (shared/furnishing.ts) is unticked and cannot be ticked. One the
// administrator unticked stays so when the sentences are said again.

import { t, tIn, tRich } from '../../i18n.ts';
import { dialectOf } from '../../session.ts';
import { DAYS_OF_REST, FURNISHED_RULES } from '../../../shared/furnishing.ts';
import type { FurnishedRule } from '../../../shared/furnishing.ts';
import type { StepKey, WorkflowKey } from '../../../shared/workflow.ts';
import type { Child } from '../../ui/dom.ts';
import { Slot } from '../../ui/atoms/slot.ts';
import { Strong } from '../../ui/atoms/text.ts';
import { CheckGroup } from '../../ui/molecules/check-group.ts';
import type { CheckGroupHandle } from '../../ui/molecules/check-group.ts';

/** The rules in the order they are shown: what arrives and is put aside, then what brings a conversation back. */
const SHOWN: FurnishedRule[] = ['aside', ...FURNISHED_RULES.filter((rule) => rule !== 'aside')];

/** What each rule says. */
const SENTENCE: Record<FurnishedRule, string> = { back: 'welcome.rule.back', rest: 'welcome.rule.rest', aside: 'welcome.rule.aside' };

/** A rule as a sentence, its steps in the words of a workflow and told apart. */
function sentence(rule: FurnishedRule, workflow: WorkflowKey): Child {
  const named = (step: StepKey): string => tIn(dialectOf(workflow), `box.${step}.label`);
  return tRich(SENTENCE[rule], { ours: named('ours'), waiting: named('waiting'), closed: named('closed'), days: DAYS_OF_REST }, { step: Strong });
}

export interface ProposedRulesHandle {
  element: HTMLElement;
  /** Says the rules offered again, in the words of this workflow. */
  show(workflow: WorkflowKey, offered: FurnishedRule[]): void;
  /** The rules ticked, of those offered. */
  values(): FurnishedRule[];
}

/** The rules, all ticked until one is unticked. */
export function ProposedRules(): ProposedRulesHandle {
  const unticked = new Set<FurnishedRule>();
  const slot = Slot();
  const { element } = slot;
  let shown: { offered: FurnishedRule[]; group: CheckGroupHandle } | undefined;
  const values = (): FurnishedRule[] => (shown?.group.values() ?? []) as FurnishedRule[];
  element.addEventListener('change', () => shown?.offered.forEach((rule) => (values().includes(rule) ? unticked.delete(rule) : unticked.add(rule))));
  const show = (workflow: WorkflowKey, offered: FurnishedRule[]): void => {
    const group = CheckGroup({ legend: t('welcome.proposalRules'), name: 'rules', stacked: true, toggles: true, options: SHOWN.map((rule) => ({ value: rule, label: sentence(rule, workflow), checked: offered.includes(rule) && !unticked.has(rule), disabled: !offered.includes(rule) })) });
    shown = { offered, group };
    slot.show(group.element);
  };
  return { element, show, values };
}
