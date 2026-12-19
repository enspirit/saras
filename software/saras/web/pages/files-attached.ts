// The files attached to what is being written, a reply or a new email (decision 0073): a chip each, and the button that attaches
// one more. A file chosen is given to the server at once, where it waits to be sent; its chip takes it away. Nothing is kept here.

import type { FileAttached, FileInBase64, FileToSend } from '../../shared/file-to-send.ts';
import { FILES_AT_MOST } from '../../shared/file-to-send.ts';
import { language, t } from '../i18n.ts';
import { messageOf, notify } from './actions.ts';
import { setBusy } from '../ui/atoms/button.ts';
import { AttachedFiles, sizeSaid } from '../ui/molecules/attached-files.ts';
import type { AttachedFilesHandle } from '../ui/molecules/attached-files.ts';

/** What attaches a file to what is written, and what takes one away: an operation each, of a reply or of a new email. */
export interface Attaching {
  attach: (file: FileInBase64) => Promise<FileAttached>;
  remove: (fileId: number) => Promise<unknown>;
  /** Told each time a file was attached or taken away. */
  changed?: () => void;
}

/** A file as the server takes it: its bytes in base64, which is how the browser reads them as an address. */
const inBase64 = (file: File): Promise<FileInBase64> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve({ name: file.name, type: file.type, content: String(reader.result).split(',')[1] ?? '' });
    reader.readAsDataURL(file);
  });

/** The files that wait, the list that shows them, and how one more is given. */
interface Waiting {
  files: FileToSend[];
  shown: AttachedFilesHandle;
  attach: Attaching['attach'];
  /** Shows these files, in place of those shown, and tells that they changed. */
  show: (files: FileToSend[]) => void;
}

const failed = (e: unknown): void => notify(messageOf(e), true);

const said = (bytes: number): string => sizeSaid(bytes, language());
const weight = (files: { size: number }[]): number => files.reduce((sum, file) => sum + file.size, 0);

/**
 * Gives the files chosen to the server, one after the other: it counts what waits before it takes one more. What is too large
 * all together is not read at all, and what is said then is how much room is left.
 */
async function attachAll(w: Waiting, chosen: File[]): Promise<void> {
  const left = FILES_AT_MOST - weight(w.files);
  if (weight(chosen) > left) return notify(t('files.tooLarge', { chosen: said(weight(chosen)), left: said(Math.max(0, left)), most: said(FILES_AT_MOST) }), true);
  setBusy(w.shown.button, true);
  try {
    for (const file of chosen) w.show([...w.files, (await w.attach(await inBase64(file))).file]);
  } catch (e) {
    failed(e);
  } finally {
    setBusy(w.shown.button, false);
  }
}

/** The files that wait, as they are shown, and what changes them. */
export function filesAttached(waiting: FileToSend[], { attach, remove, changed = () => {} }: Attaching): AttachedFilesHandle {
  const shown = AttachedFiles({
    label: t('files.attach'),
    language: language(),
    files: waiting,
    hint: t('files.attachTitle', { most: said(FILES_AT_MOST) }),
    total: (bytes) => t('files.total', { size: said(bytes), most: said(FILES_AT_MOST) }),
    removeLabel: (name) => t('files.remove', { name }),
    onPick: (chosen) => void attachAll(w, chosen),
    onRemove: (file) => void remove(file.id).then(() => w.show(w.files.filter((other) => other.id !== file.id)), failed),
  });
  const w: Waiting = { files: [...waiting], shown, attach, show: (next) => ((w.files = next), shown.set(next), changed()) };
  return shown;
}
