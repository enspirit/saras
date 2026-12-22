// The words a sorting line asks of a subject (decisions 0089, 0135): how a subject is read, and the words one of several
// a line may say, any of which a subject may hold.

/** What answers or forwards an email says before its subject, once or several times: `Re:`, `Fwd:`, `TR:`, `AW:`, `RE[2]:`… */
const PREFIXES = /^(\s*(re|fwd?|tr|aw|wg|sv|antw|réf)\s*(\[\d+\])?\s*:)+\s*/iu;

/** A subject without what answers or forwards it says first, its spaces as one: what a line of a subject is written from. */
export const subjectWithoutPrefixes = (subject: string): string => subject.replace(PREFIXES, '').replace(/\s+/g, ' ').trim();

/** A subject as a line compares it: without its prefixes, its case or its accents. */
export const subjectCompared = (subject: string): string => subjectWithoutPrefixes(subject).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** What parts the words a line says: a bar, outside quotes. */
const BAR = '|';
const QUOTE = '"';

/**
 * The words a line says, one of several: parted by a bar, each without its prefixes and with its spaces as one; between
 * quotes a bar is a sign as any other, and the quotes are not of the words. Those that are nothing are left out.
 */
export function wordsSaid(said: string): string[] {
  const found = [''];
  let quoted = false;
  for (const sign of said) {
    if (sign === QUOTE) quoted = !quoted;
    else if (sign === BAR && !quoted) found.push('');
    else found[found.length - 1] += sign;
  }
  return found.map(subjectWithoutPrefixes).filter((words) => words !== '');
}

/** Words as a line writes them among others: between quotes when they hold a bar. */
export const wordsWritten = (words: string): string => (words.includes(BAR) ? QUOTE + words + QUOTE : words);

/** What a line keeps of the words said: each as `wordsSaid` reads it, in lower case, a bar between two; nothing, of no word. */
export const wordsKept = (said: string): string => wordsSaid(said).map((words) => wordsWritten(words.toLowerCase())).join(` ${BAR} `);

/** A letter or a digit: what a word is made of. */
const IN_A_WORD = /[\p{L}\p{N}]/u;

/** Whether `words` are found in `text` where a word starts: `art` is not in `party`, `factur` is in `factures`. */
const atAWordStart = (text: string, words: string): boolean => {
  for (let at = text.indexOf(words); at >= 0; at = text.indexOf(words, at + 1)) {
    if (at === 0 || !IN_A_WORD.test(words[0]!) || !IN_A_WORD.test(text[at - 1]!)) return true;
  }
  return false;
};

/** Whether a subject holds the words of a line: one of those it says, compared alike and without quotes, where a word of it starts. */
export const subjectMeets = (said: string, subject: string): boolean => {
  const read = subjectCompared(subject).replaceAll(QUOTE, '');
  return wordsSaid(said).some((words) => atAWordStart(read, subjectCompared(words)));
};
