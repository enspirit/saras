import { cx, h } from '../dom.ts';

/** The glyphs of the icon font that the interface uses (see .icon in design/atoms/icon.css). */
export type IconName =
  | 'archive' | 'arrow-right' | 'ban' | 'bold' | 'book-open' | 'code' | 'download' | 'play' | 'sparkles' | 'tag' | 'check' | 'chevron-down' | 'chevron-left' | 'chevron-right' | 'copy' | 'folder' | 'forward' | 'key' | 'shield-check' | 'user-plus' | 'circle-alert' | 'circle-question-mark' | 'ellipsis' | 'eye' | 'eye-off' | 'file-text' | 'globe' | 'inbox' | 'info' | 'italic' | 'kanban'
  | 'link' | 'list' | 'list-ordered' | 'lock' | 'log-out' | 'mail' | 'mail-check' | 'merge' | 'panel-left-close' | 'panel-left-open' | 'paperclip' | 'pen-line' | 'pencil' | 'plug' | 'plus'
  | 'funnel' | 'history' | 'refresh-cw' | 'remove-formatting' | 'reply' | 'reply-all' | 'search' | 'send' | 'settings' | 'spell-check' | 'split' | 'timer' | 'trash' | 'triangle-alert'
  | 'underline' | 'undo' | 'users' | 'x';

export type Size = 'small' | 'medium' | 'large';

/** A decorative glyph: what it means is always said in words next to it, or by its button's label. */
export function Icon(name: IconName, { size = 'medium' }: { size?: Size } = {}): HTMLElement {
  return h('i', { class: cx('icon', `icon--${name}`, size !== 'medium' && `icon--${size}`), 'aria-hidden': 'true' });
}
