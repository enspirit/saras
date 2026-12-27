// Pure: what is read of a message that carries files, from what its server says of its structure
// (decision 0061). The text a member reads, and the images that text shows, are read; the files
// are not: only their name, their type and their size are kept, and the structure says them. The
// message is then put together again as its server holds it, each file empty, and read as any other.
import type { MessageStructureObject } from 'imapflow';

type Node = MessageStructureObject;

/** Under what a server spares by not handing the files over, the message is read whole: one command less is worth more. */
export const SPARED_MIN = 32 * 1024;

/** The header a file that was not read says its size under, in the message put together again. */
export const SIZE_HEADER = 'x-saras-size';

const leavesOf = (node: Node): Node[] => (node.childNodes?.length ? node.childNodes.flatMap(leavesOf) : [node]);
const everyNode = (node: Node): Node[] => [node, ...(node.childNodes ?? []).flatMap(everyNode)];

/** The text of the message: plain or HTML, and not said to be a file. */
const isText = ({ type, disposition }: Node): boolean => /^text\/(plain|html)$/i.test(type) && (!disposition || disposition.toLowerCase() === 'inline');

/** What a member is shown of the message: its text, and the images its text may show, which are named by an identifier. */
const isShown = (leaf: Node): boolean => isText(leaf) || (Boolean(leaf.id) && /^image\//i.test(leaf.type));

/** A structure this reading does not take: no part, a message within the message, or a part its server gave no number. */
const unusual = (structure: Node): boolean => !structure.childNodes?.length || everyNode(structure).some((node) => /^message\//i.test(node.type)) || leavesOf(structure).some((leaf) => !leaf.part);

/** The parts to read of a message, by number; null where it is to be read whole: its structure is unusual, or it carries too little to spare. */
export function partsToRead(structure: Node | undefined): string[] | null {
  if (!structure || unusual(structure)) return null;
  const leaves = leavesOf(structure);
  const spared = leaves.filter((leaf) => !isShown(leaf)).reduce((sum, leaf) => sum + (leaf.size ?? 0), 0);
  return spared < SPARED_MIN ? null : leaves.filter(isShown).map((leaf) => leaf.part!);
}

/** How many bytes a file holds once decoded, from what it weighs as it travels: lines of 76 characters in base64. */
export function decodedSize({ encoding, size = 0 }: Pick<Node, 'encoding' | 'size'>): number {
  if (encoding?.toLowerCase() !== 'base64') return size;
  return Math.floor(((size - 2 * Math.floor(size / 78)) * 3) / 4);
}

/** A value of a header, on one line whatever a server said. */
const oneLine = (value: string): string => value.replace(/[\x00-\x1f\x7f]+/g, ' ');

/** A parameter of a header: as it is when it is plain, encoded otherwise (RFC 2231), so that nothing a file is named can end the header. */
function parameter(name: string, value: string): string {
  const key = name.replace(/[^\w-]/g, '');
  if (/^[\w .-]*$/.test(value)) return `; ${key}="${value}"`;
  return `; ${key}*=utf-8''${encodeURIComponent(value).replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;
}

const parameters = (of: Record<string, string> | undefined, but: string[] = []): string =>
  Object.entries(of ?? {}).filter(([name]) => !but.includes(name.toLowerCase())).map(([name, value]) => parameter(name, String(value))).join('');

/** The headers of a part that is not made of others, as its server described it; one that was not read says its size. */
function leafHeaders(leaf: Node, read: boolean): string[] {
  return [
    `Content-Type: ${oneLine(leaf.type)}${parameters(leaf.parameters)}`,
    ...(leaf.encoding ? [`Content-Transfer-Encoding: ${oneLine(leaf.encoding)}`] : []),
    ...(leaf.disposition ? [`Content-Disposition: ${oneLine(leaf.disposition)}${parameters(leaf.dispositionParameters)}`] : []),
    ...(leaf.id ? [`Content-ID: ${oneLine(leaf.id)}`] : []),
    ...(read ? [] : [`${SIZE_HEADER}: ${decodedSize(leaf)}`]),
  ];
}

const CRLF = Buffer.from('\r\n');
const line = (text: string): Buffer => Buffer.from(`${text}\r\n`);

/**
 * A part as it travels: its headers, an empty line, and what it holds. One that was not read ends at the empty line: a line
 * break after it would be read as two bytes of the file.
 */
function partOf(node: Node, parts: Map<string, Buffer>, boundary: string, depth = '0'): Buffer {
  if (!node.childNodes?.length) {
    const read = parts.get(node.part ?? '');
    return Buffer.concat([...leafHeaders(node, Boolean(read)).map(line), CRLF, ...(read ? [read, CRLF] : [])]);
  }
  const between = `${boundary}-${depth}`;
  const children = node.childNodes.flatMap((child, i) => [line(`--${between}`), partOf(child, parts, boundary, `${depth}.${i}`)]);
  return Buffer.concat([line(`Content-Type: ${oneLine(node.type)}${parameters(node.parameters, ['boundary'])}; boundary="${between}"`), CRLF, ...children, line(`--${between}--`)]);
}

/** The headers of a message without those that say how it is made, which the message put together again says itself. */
const withoutItsMaking = (headers: Buffer): string =>
  headers.toString('latin1').replace(/\r?\n(?=[ \t])/g, '\u0000').split(/\r?\n/).filter((field) => field && !/^(content-type|content-transfer-encoding)\s*:/i.test(field)).join('\r\n').replaceAll('\u0000', '\r\n');

/**
 * A message put together again from its headers, its structure and the parts that were read of it: what its server holds, each part
 * that was not read being empty. `boundary` is a text no part holds.
 */
export const rebuilt = (headers: Buffer, structure: Node, parts: Map<string, Buffer>, boundary: string): Buffer =>
  Buffer.concat([Buffer.from(`${withoutItsMaking(headers)}\r\n`, 'latin1'), partOf(structure, parts, boundary)]);
