// How an email starts, as a card says it: most open with a greeting (*Bonjour,*, *Hello Daniel,*), which tells two conversations
// apart from none, and the card has two lines for it. A short first line that ends with a comma or an exclamation mark is
// left out, when something follows it; the lines of what is left run together.

/** The longest first line taken as a greeting: *Bonjour Madame Marchand,* is one, a sentence is not. */
const GREETING = /^\s*[^\n]{1,40}[,!]\s*\n/;

/** How an email starts, without its greeting, on one line. */
export function withoutGreeting(text: string): string {
  const rest = text.replace(GREETING, '');
  return (rest.trim() ? rest : text).replace(/\s+/g, ' ').trim();
}
