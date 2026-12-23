// An attribute of an email: something an organisation wants to know about each one, to
// organise itself — where it stands, how urgent it is, who takes care of it, what it is about.

/** A list of values the organisation defines, or one of its members. */
export const ATTRIBUTE_KINDS = ['choice', 'member'] as const;
export type AttributeKind = (typeof ATTRIBUTE_KINDS)[number];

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
}

/** A value of a choice as an administrator gives it: with its key when it is one the attribute has already, which it keeps. */
export interface ValueGiven {
  key?: string;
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
  /** Pre-configured ("Stands in"): its name and its values are fixed and it cannot be deleted; the colours of its values can be changed. */
  system: boolean;
}

/** What an administrator gives to make or change an attribute. */
export interface AttributeGiven {
  name: string;
  kind: AttributeKind;
  values: ValueGiven[];
}

/** The value an email has for an attribute, which is its thread's: a member gave it, by hand (decision 0044), or a rule did, which it names (decision 0071). */
export interface ValueOfEmail {
  value: string;
  /** The kind of the rule that gave it; none, when a member did. */
  rule?: string;
}
