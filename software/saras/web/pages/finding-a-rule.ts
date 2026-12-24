// Finding a rule on the page of the rules by the sender it speaks of, or who it says the email was sent to: what is typed, an address or a part of one.
import { domainOf, kindOfPattern } from '../../shared/rule.ts';

/**
 * Whether a line's pattern is one a member looks for by what they type: the pattern holds it (`dimagin` finds `@dimagin.be`), or,
 * of a domain or a glob, what is typed is an address at the domain it names (`ann@dimagin.be` finds `@dimagin.be` too).
 */
export function sought(pattern: string, typed: string): boolean {
  const text = typed.trim().toLowerCase();
  const domain = domainOf(pattern);
  return text !== '' && (pattern.includes(text) || (kindOfPattern(pattern) !== 'address' && domain !== undefined && text.endsWith(`@${domain}`)));
}
