// What an organisation is furnished with when it starts: the words of its workflow, the attributes of its own, how its
// board splits, the rules it starts with and the replies prepared for it. A furnishing is proposed from what its founder
// says bothers them about email, alone or as a team; they change it before it is applied.
import type { WorkflowKey } from './workflow.ts';

/** Who answers the email of the organisation. */
export type Who = 'alone' | 'team';

/** What bothers about email: each problem is asked of who answers alone, of a team, or of both. */
export type Bother = 'inbox' | 'noise' | 'mailboxes' | 'turn' | 'chase' | 'todos' | 'person' | 'repeat';

/** The problems offered to each, in the order they are shown. */
export const BOTHERS: Record<Who, Bother[]> = {
  alone: ['inbox', 'noise', 'mailboxes', 'turn', 'chase', 'todos'],
  team: ['person', 'repeat', 'noise', 'turn', 'chase', 'todos'],
};

/** What a founder answered. */
export interface Answers {
  who: Who;
  bothers: Bother[];
}

/** The attributes a furnishing may hold, in the order they are offered. */
export const FURNISHED_ATTRIBUTES = ['type', 'who', 'priority', 'relationship', 'category'] as const;
export type FurnishedAttribute = (typeof FURNISHED_ATTRIBUTES)[number];

/** What a board may split by: one of its attributes. */
export type FurnishedSplit = FurnishedAttribute;

/** The rules a furnishing may hold: a reply brings a conversation back, so does a week without one, what nobody wrote by hand (newsletters, receipts, notifications) is put aside when it arrives. */
export const FURNISHED_RULES = ['back', 'rest', 'aside'] as const;
export type FurnishedRule = (typeof FURNISHED_RULES)[number];

/** The days a conversation rests where we wait for an answer before a furnished rule brings it back. */
export const DAYS_OF_REST = 7;

/** The replies prepared per category of an email. */
export const CATEGORY_REPLIES = ['question', 'problem', 'request', 'billing'] as const;

/** The replies prepared: one for any email, one that says an email was received and will be answered, and one per category. */
export const FURNISHED_REPLIES = ['general', 'acknowledge', ...CATEGORY_REPLIES] as const;
export type FurnishedReply = (typeof FURNISHED_REPLIES)[number];

export interface Furnishing {
  workflow: WorkflowKey;
  attributes: FurnishedAttribute[];
  /** The attribute a board of its own splits by, a sub-board per value; none, and no such board is made. */
  split: FurnishedSplit | null;
  rules: FurnishedRule[];
  replies: FurnishedReply[];
}

/** What answers each problem: the words of the workflow, and the attributes it takes. */
const ANSWER: Record<Who, Partial<Record<Bother, [WorkflowKey, FurnishedAttribute[]]>>> = {
  alone: {
    inbox: ['inbox', ['type']],
    noise: ['inbox', ['type']],
    mailboxes: ['camps', ['type']],
    turn: ['camps', ['type', 'priority', 'relationship']],
    chase: ['camps', ['type', 'relationship']],
    todos: ['tasks', ['type', 'priority']],
  },
  team: {
    person: ['desk', ['type', 'who', 'category']],
    repeat: ['desk', ['type', 'category']],
    noise: ['inbox', ['type']],
    turn: ['camps', ['type', 'priority', 'relationship']],
    chase: ['camps', ['type', 'relationship']],
    todos: ['tasks', ['type', 'who', 'priority']],
  },
};

/** The rules a set of attributes allows: two hold for any; setting aside needs the type, which says what was set aside. */
export const rulesOf = (attributes: FurnishedAttribute[]): FurnishedRule[] => ['back', 'rest', ...(attributes.includes('type') ? (['aside'] as const) : [])];

/** The replies a set of attributes allows: the general one and the acknowledgement, and one per category where emails have one. */
export const repliesOf = (attributes: FurnishedAttribute[]): FurnishedReply[] => ['general', 'acknowledge', ...(attributes.includes('category') ? CATEGORY_REPLIES : [])];

/** Whether an acknowledgement is proposed with a workflow: with the support desk, where who writes is told at once that they were heard. */
export const acknowledges = (workflow: WorkflowKey): boolean => workflow === 'desk';

/**
 * What the board furnished splits by, which follows from the attributes and is not asked: who takes an email, where emails
 * have one, for a team then sees who has what; else what an email asks; else nothing, and no such board is made.
 */
export const splitFor = (attributes: FurnishedAttribute[]): FurnishedSplit | null => (['who', 'category'] as const).find((attribute) => attributes.includes(attribute)) ?? null;

/**
 * The furnishing proposed for what was answered. The problems count in the order they are shown: the first ticked gives the
 * words of the workflow, the attributes of all add up, and so do the rules. What the board splits by follows from
 * the attributes (splitFor); a reply per category is prepared when the same questions come over and over, and an
 * acknowledgement with the support desk.
 */
export function furnishingFor({ who, bothers }: Answers): Furnishing {
  const ticked = BOTHERS[who].filter((bother) => bothers.includes(bother)).map((bother) => ANSWER[who][bother]!);
  const attributes = FURNISHED_ATTRIBUTES.filter((attribute) => ticked.some(([, takes]) => takes.includes(attribute)));
  const workflow = ticked[0]?.[0] ?? 'camps';
  const perCategory = bothers.includes('repeat') && attributes.includes('category') ? CATEGORY_REPLIES : [];
  return { workflow, attributes, split: splitFor(attributes), rules: rulesOf(attributes), replies: ['general', ...(acknowledges(workflow) ? (['acknowledge'] as const) : []), ...perCategory] };
}
