// The HTML of a received email, as it may be shown. Like the HTML of replies (html.ts) it is
// rebuilt from a list: every tag of the result is written here, with the attributes of a
// list and no other. The list is longer, since a received email is laid out by whoever wrote
// it: tables, fonts, colours, styles. Nothing in the result runs, asks another host for
// anything but an image it shows, or leads anywhere but to the web or to an address. Pure.
//
// It is one of two guards: the document is also served under a policy that forbids scripts
// and every request but images (src/tooling/http/emails.ts).

const TAGS = new Set(
  'a abbr b blockquote br caption center code col colgroup dd div dl dt em font h1 h2 h3 h4 h5 h6 hr i img li ol p pre s small span strike strong sub sup table tbody td tfoot th thead tr u ul'.split(' '),
);
const VOID = new Set(['br', 'hr', 'img', 'col']);
/** How an email lays itself out. No `id`, no `name`, nothing that starts with `on`. */
const ATTRIBUTES = new Set('align alt bgcolor border cellpadding cellspacing class color colspan dir face height lang rowspan size style title valign width'.split(' '));

/** Elements whose content is not text to show. */
const DROPPED_WITH_CONTENT = /<(script|head|title|iframe|object|embed|noscript|template|svg|math|form|select|textarea|button)\b[\s\S]*?<\/\1\s*>/gi;
/** What says how a document is to be read, and shows nothing: its doctype, what XML declares, what a mail program left outside a comment. */
const DECLARATION = /<[!?][^>]*>/g;
const STYLE = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;
/** A tag: its name, and its attributes, in which a quoted value may hold a ">". */
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
const ATTRIBUTE = /([a-zA-Z][\w:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/** Where a link may lead, said in so many letters: no entity is read as part of it. */
const LEADS_SOMEWHERE_SAFE = /^(https?:\/\/|mailto:)/i;
/** An image the email carries in itself. */
const CARRIED_IMAGE = /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i;
/** An image hosted elsewhere, shown as a mail client shows it (decision 0091): written with its scheme, or with none, read as https. */
const HOSTED_IMAGE = /^(https?:)?\/\/[^\s"'<>]+$/i;
/** An image the email carries as a file of its message, named by its Content-ID (RFC 2392): read again from the mailbox, and put in as data. */
const FILE_IMAGE = /^cid:(.+)$/i;
/** The images of files, by Content-ID, as data the document carries. */
export type CarriedImages = Map<string, string>;
const contentIdOf = (src: string): string | null => {
  const id = FILE_IMAGE.exec(src)?.[1];
  if (!id) return null;
  try {
    return decodeURIComponent(id).trim();
  } catch {
    return id.trim();
  }
};

/** A size that shows nothing: 0 or 1 pixel. */
const NO_SIZE = /^\s*[01](px)?\s*$/i;
/** A style that shows nothing of the image. */
const UNSEEN = /(^|;)\s*((width|height|max-width|max-height)\s*:\s*[01](px)?\s*(!important)?\s*(;|$)|display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(\.0*)?\s*(;|$))/i;

/** A value between the quotes we write. Its entities stay as they were written: none can end the attribute. */
const quoted = (value: string): string => value.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The attributes of a tag as they were written, by name; the first of a name wins, as in a browser. */
function attributesOf(inside: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [, name = '', double, single, bare] of inside.matchAll(ATTRIBUTE)) {
    if (!found.has(name.toLowerCase())) found.set(name.toLowerCase(), (double ?? single ?? bare ?? '').trim());
  }
  return found;
}

/** The attributes of every image of an HTML. */
const imagesOf = (html: string): Map<string, string>[] =>
  [...html.matchAll(TAG)].filter(([, closing, name = '']) => !closing && name.toLowerCase() === 'img').map(([, , , inside = '']) => attributesOf(inside));

/** An image there only to tell its host that the email was opened: one that shows nothing. */
const isTracking = (written: Map<string, string>): boolean =>
  NO_SIZE.test(written.get('width') ?? '') || NO_SIZE.test(written.get('height') ?? '') || UNSEEN.test(written.get('style') ?? '');

/** Where an image is read from, as we write it; nothing for one held back. */
function imageSource(written: Map<string, string>, carried: CarriedImages): string {
  const src = written.get('src') ?? '';
  const data = carried.get(contentIdOf(src) ?? '') ?? src;
  if (CARRIED_IMAGE.test(data)) return ` src="${quoted(data)}"`;
  if (!HOSTED_IMAGE.test(src) || isTracking(written)) return '';
  return ` src="${quoted(src.replace(/^\/\//, 'https://'))}" referrerpolicy="no-referrer"`;
}

/** What only one element may have: where a link leads, and where an image is read from. */
function ownAttributes(name: string, written: Map<string, string>, carried: CarriedImages): string {
  const href = written.get('href') ?? '';
  if (name === 'a') return `${LEADS_SOMEWHERE_SAFE.test(href) ? ` href="${quoted(href)}"` : ''} target="_blank" rel="noopener noreferrer"`;
  return name === 'img' ? imageSource(written, carried) : '';
}

/** A tag as we write it ourselves; nothing for one an email is not shown with. */
function rewritten([, closing, rawName = '', inside = '']: RegExpMatchArray, carried: CarriedImages): string {
  const name = rawName.toLowerCase();
  if (!TAGS.has(name)) return '';
  if (closing) return VOID.has(name) ? '' : `</${name}>`;
  const written = attributesOf(inside);
  const kept = [...written].filter(([attribute]) => ATTRIBUTES.has(attribute)).map(([attribute, value]) => ` ${attribute}="${quoted(value)}"`);
  return `<${name}${kept.join('')}${ownAttributes(name, written, carried)}>`;
}

/** A stray "<" in text is escaped: nothing opens a tag but what we wrote. */
const textOnly = (chunk: string): string => chunk.replace(/</g, '&lt;');

/** The body of an email, rebuilt. */
function body(source: string, carried: CarriedImages): string {
  let out = '';
  let last = 0;
  for (const match of source.matchAll(TAG)) {
    out += textOnly(source.slice(last, match.index)) + rewritten(match, carried);
    last = match.index + match[0].length;
  }
  return out + textOnly(source.slice(last));
}

/** The style sheets an email brings, wherever it wrote them. Without a "<", none can end the element we put it in. */
const styleSheets = (html: string): string => [...html.matchAll(STYLE)].map(([, css = '']) => `<style>${css.replace(/</g, '')}</style>`).join('');

/**
 * How an email that says nothing of it looks: a sheet of paper, white whatever the theme of the
 * interface, with a margin, in the fonts and sizes the interface reads in, and no wider than
 * where it is shown. A word is cut only where it fits no line, so that a table of a signature keeps
 * its names whole; a link, which is long, is cut wherever it must. On a phone, the margin is
 * smaller. An email that says how it looks is obeyed: its style sheets come after.
 */
const OURS = `<style>
html{color-scheme:light;background:#fff}
html,body{height:auto!important;min-height:0!important}
body{margin:0;padding:16px 20px;color:#1f2328;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-size:14px;line-height:1.5;overflow-wrap:break-word}
img,table{max-width:100%}img{height:auto}
a{color:#1a56db;overflow-wrap:anywhere}
@media (max-width:480px){body{padding:12px 16px}}
blockquote{margin:0 0 0 2px;padding:0 0 0 12px;border-left:2px solid #d0d7de;color:#57606a}
hr{border:0;border-top:1px solid #d8dee4;margin:16px 0}
pre{white-space:pre-wrap}
</style>`.replace(/\n/g, '');

/** The images an email shows of the files of its message: their Content-IDs, each once, in the order the HTML names them. */
export const fileImagesOf = (html: string): string[] => [
  ...new Set(
    imagesOf(html)
      .map((written) => contentIdOf(written.get('src') ?? ''))
      .filter((id): id is string => !!id),
  ),
];

/** As data a document carries, an image read from the mailbox: of a type a browser shows without running anything of it, or nothing. */
export const asData = (type: string, content: Buffer): string | null => {
  const data = `data:${type.split(';')[0]?.trim().toLowerCase()};base64,${content.toString('base64')}`;
  return CARRIED_IMAGE.test(data) ? data : null;
};

/** A received email as a document of its own, to be shown in a frame. Links open elsewhere than in the frame; no request it makes says where it was made from. */
export function receivedDocument(html: string, carried: CarriedImages = new Map()): string {
  const source = html.replace(/<!--[\s\S]*?-->/g, '').replace(DECLARATION, '');
  const shown = body(source.replace(STYLE, '').replace(DROPPED_WITH_CONTENT, ''), carried);
  return `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><meta name="referrer" content="no-referrer">${OURS}${styleSheets(source)}</head><body>${shown}</body></html>`;
}

/** Whether an email holds an image hosted elsewhere that is held back, since it shows nothing and is there only to tell that the email was opened. */
export const holdsHostedImages = (html: string): boolean =>
  imagesOf(html).some((written) => HOSTED_IMAGE.test(written.get('src') ?? '') && isTracking(written));
