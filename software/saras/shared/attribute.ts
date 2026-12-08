// An attribute of an email: something an organisation wants to know about each one, to
// organise itself — where it stands, how urgent it is, who takes care of it, what it is about.

/** A list of values the organisation defines, or one of its members. */
export const ATTRIBUTE_KINDS = ['choice', 'member'] as const;
export type AttributeKind = (typeof ATTRIBUTE_KINDS)[number];

/**
 * Who decides the value when an email is sorted:
 *   nobody   no one: members set it by hand
 *   elo      a rule written in Elo, which costs nothing
 */
export const DECIDERS = ['nobody', 'elo'] as const;
export type Decider = (typeof DECIDERS)[number];

/** The attribute every organisation has, which the application itself relies on: where an email stands. */
export const STATUS = 'status';

/** The colours a value can be shown in. Grey is the one a value has until it is given another. */
export const VALUE_COLORS = ['grey', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'sky', 'teal', 'brown'] as const;
export type ValueColor = (typeof VALUE_COLORS)[number];

export interface AttributeValue {
  key: string;
  label: string;
  /** The colour it is shown in; a member has none. */
  color?: ValueColor;
  /** Whether a reply can be written while a thread stands here: "Stands in" only (the workflow of decision 0041). */
  replyable?: boolean;
  /** The glyph of the step, shown with it. */
  icon?: string;
  /** The moves a member makes from here, as buttons: where each leads, and the translation key of what the button says. */
  moves?: { to: string; label: string }[];
}

/** A value of a choice as an administrator gives it. */
export interface ValueGiven {
  label: string;
  color: ValueColor;
}

export interface Attribute {
  /** What boards and emails name it by: `status`, or a number for one of the organisation's own. */
  key: string;
  name: string;
  kind: AttributeKind;
  /** The values of a choice; empty for a member. */
  values: AttributeValue[];
  decidedBy: Decider;
  /** The rule, in Elo: given the email as `_`, the key of a value, or null to say nothing. */
  elo: string;
  /** Pre-configured ("Stands in"): its name and its values are fixed and it cannot be deleted; how it is decided and the colours of its values can be changed. */
  system: boolean;
}

/** The value of "Stands in" no rule gives: an email is replied by replying to it. */
export const REPLIED = 'sent';

/** The values a rule may give. */
export const valuesForRules = ({ key, values }: Pick<Attribute, 'key' | 'values'>): AttributeValue[] => (key === STATUS ? values.filter((value) => value.key !== REPLIED) : values);

/**
 * What a rule writes to give a value: its label. Of the pre-configured attribute, whose values
 * are named in each reader's language, its key.
 */
export const saidInRule = ({ system }: Pick<Attribute, 'system'>, value: AttributeValue): string => (system ? value.key : value.label);

/** What an administrator gives to make or change an attribute. */
export interface AttributeGiven {
  name: string;
  kind: AttributeKind;
  values: ValueGiven[];
  decidedBy: Decider;
  elo: string;
}

/**
 * The value an email has for an attribute, and who decided it: a rule, or a member by hand.
 * Nobody, for where an email stands while it is where an email starts; and for a value that
 * comes from before attributes were decided this way (a priority the AI gave, when it sorted).
 */
export interface ValueOfEmail {
  value: string;
  source: 'rule' | 'user' | 'nobody';
  /** Why, when the rule that decided it said. */
  reason?: string;
}

/** What trying a rule on recent emails gives: for each, the value it would get (by its key) and the one it has now. */
export interface RuleTried {
  subject: string;
  from: string;
  value: string | null;
  now: ValueOfEmail | null;
}

/** What is wrong in a rule, and where: so that it is shown on the word it is about. */
export interface RuleProblem {
  line: number;
  column: number;
  /** How many characters it is about, from there. */
  length: number;
  message: string;
  /** The field that was probably meant, when the rule names one an email does not have. */
  suggestion: string | null;
}

/** What applying a rule again to the emails already kept did. */
export interface SortedAgain {
  examined: number;
  changed: number;
}

/**
 * The email as a rule is given it (`_`), as an Elo type. The type checker reads it, so that a
 * rule naming a field an email does not have is refused when it is saved; the page shows it,
 * so that who writes a rule knows what there is.
 */
export const EMAIL_FOR_RULES = `{
  from: { name: String, address: String },
  to: [{ name: String, address: String }],
  cc: [{ name: String, address: String }],
  subject: String,
  text: String,
  attachments: [{ name: String, type: String, size: Int }],
  date: String,
  mailbox: String,
  answered: Bool,
  headers: { listUnsubscribe: String, listId: String, autoSubmitted: String, precedence: String },
  thread: { status: String, replied: Bool, messages: Int }
}`;

/** The same, field by field, for who writes a rule: what there is to read, and its type. */
export const EMAIL_FIELDS = [
  { path: '_.from.address', type: 'String' },
  { path: '_.from.name', type: 'String' },
  { path: '_.to', type: '[{ name, address }]' },
  { path: '_.cc', type: '[{ name, address }]' },
  { path: '_.subject', type: 'String' },
  { path: '_.text', type: 'String' },
  { path: '_.attachments', type: '[{ name, type, size }]' },
  { path: '_.date', type: 'String' },
  { path: '_.mailbox', type: 'String' },
  { path: '_.answered', type: 'Bool' },
  { path: '_.thread.status', type: 'String' },
  { path: '_.thread.replied', type: 'Bool' },
  { path: '_.thread.messages', type: 'Int' },
  { path: '_.headers.listUnsubscribe', type: 'String' },
  { path: '_.headers.listId', type: 'String' },
  { path: '_.headers.autoSubmitted', type: 'String' },
  { path: '_.headers.precedence', type: 'String' },
] as const;
export type EmailFieldPath = (typeof EMAIL_FIELDS)[number]['path'];

