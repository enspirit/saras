// A name said short, where a card or a chip has no room for the whole of it, which is then said where the pointer rests: the first
// word of a member's name, or what stands before the @ of an address.

const first = (name: string): string => name.trim().split(/[@\s]/)[0] || name;

/** A name said short among others: its first word, or the whole of it when another of them starts with that word. */
export const shortAmong = (name: string, all: string[]): string => (all.filter((other) => first(other) === first(name)).length > 1 ? name : first(name));
