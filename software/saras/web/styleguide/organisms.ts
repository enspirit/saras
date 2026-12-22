// The organisms: the large regions of a screen, with sample content.

import { t } from '../i18n.ts';
import { sampleHeader } from './samples.ts';
import { sampleThread } from './threads.ts';
import type { ThreadStateIs } from '../ui/atoms/thread-state.ts';
import type { ThreadCardEntry } from '../ui/molecules/thread-card.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button } from '../ui/atoms/button.ts';
import { Input } from '../ui/atoms/input.ts';
import { Heading, Prose, RichText, Text } from '../ui/atoms/text.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Brand } from '../ui/brand.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { Form } from '../ui/molecules/form.ts';
import { Message } from '../ui/molecules/message.ts';
import { BoardSketch } from '../ui/molecules/board-sketch.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { AuthPanel } from '../ui/organisms/auth-panel.ts';
import { KanbanColumn, KanbanView } from '../ui/organisms/kanban.ts';
import { MailboxView } from '../ui/organisms/mailbox.ts';
import { Columns } from '../ui/organisms/page.ts';
import { PlainPage } from '../ui/organisms/plain-page.ts';
import { Reading } from '../ui/organisms/reading.ts';

const mailboxCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.mailbox') },
    MailboxView({
      title: t('box.ours.label'), count: 2, meta: t('mailbox.fetchedAt', { time: '08:13' }), action: Button(t('mailbox.refresh'), { variant: 'ghost', icon: 'refresh-cw', iconOnly: true }),
      items: [sampleThread('theirs', { current: true }), sampleThread('ai', { with: 'Sophie Leroy', party: 'Sophie Leroy', title: t('styleguide.sample.subject2') }), sampleThread('ours', { with: 'Marc Dubois', party: 'Marc Dubois, Alex Morgan', title: t('styleguide.sample.subject3') })],
      empty: EmptyState(t('box.ours.empty'), { icon: 'mail' }), idle: EmptyState(t('mailbox.select'), { icon: 'mail' }), backHref: '#', backLabel: t('mailbox.back'),
      detail: Reading({ header: sampleHeader() },
        Message(Prose(t('styleguide.sample.body'))),
        Panel({ icon: 'check', title: t('reply.sentTitle'), meta: '08:13', badges: [Badge(t('reply.edited'), 'neutral')], facts: [[t('composer.to'), 'claire@client.example']] }, RichText(t('styleguide.sample.rich'))),
      ),
    }),
  );

/** A board seen as a kanban: a few cards in its columns, in each state a conversation may stand in, one column empty, one with more to show, one folded, left out by the filters. */
const kanbanCard = (): HTMLDivElement => {
  const card = (party: string, title: string, is: ThreadStateIs, over: Partial<ThreadCardEntry> = {}) => sampleThread(is, { with: party, party, title, raised: true, ...over });
  return Card({ title: t('styleguide.kanban') },
    KanbanView({
      title: t('styleguide.sample.board'), count: 4, action: Button(t('boards.edit'), { variant: 'ghost', icon: 'pencil', iconOnly: true }),
      columns: [
        KanbanColumn({ title: t('box.ours.label'), count: 23, empty: t('boards.columnEmpty'), cards: [card('Claire Martin', t('styleguide.sample.subject'), 'theirs', { tags: [ValueChip(t('attributes.color.red'), { color: 'red', small: true })] }), card('Sophie Leroy', t('styleguide.sample.subject2'), 'ai', { mailbox: { label: 'contact', title: 'contact@client.example', shared: true } }), card('Paul Lambert', t('styleguide.sample.subject2'), 'draft')], more: Button(t('boards.showMore', { count: 20 }), { variant: 'ghost', size: 'small', block: true }) }),
        KanbanColumn({ title: t('box.waiting.label'), count: 1, empty: t('boards.columnEmpty'), cards: [card('Marc Dubois', t('styleguide.sample.subject3'), 'ours')] }),
        KanbanColumn({ title: t('box.closed.label'), count: 0, empty: t('boards.columnEmpty'), cards: [] }),
        KanbanColumn({ title: t('box.dropped.label'), count: 0, empty: t('boards.columnEmpty'), cards: [], fold: { folded: true, why: t('boards.columnLeftOut'), unfold: t('boards.columnUnfold'), fold: t('boards.columnFold') } }),
      ],
    }),
  );
};

const authPanelCard = (brand: Brand): HTMLDivElement =>
  Card({ title: t('styleguide.authPanel') },
    AuthPanel({ brand, tagline: brand.tagline, points: [{ icon: 'lock', text: t('auth.pointZdr') }, { icon: 'eye-off', text: t('auth.pointMinimal') }], title: t('auth.signIn'), foot: t('styleguide.authFoot') },
      Form(Field(t('auth.email'), Input({ type: 'email' })), Button(t('auth.signIn'), { variant: 'primary', size: 'large', block: true }))),
  );

export const organismsSection = (brand: Brand): Child[] => [
  Heading(2, t('styleguide.organisms')),
  Card({ title: t('styleguide.readingHeader') }, sampleHeader()),
  mailboxCard(),
  kanbanCard(),
  Card({ title: t('styleguide.columns') }, Columns(Card({}, Text({}, t('styleguide.cardText'))), Card({}, Text({ muted: true, small: true }, t('styleguide.cardText'))))),
  authPanelCard(brand),
  Card({ title: t('styleguide.plainPage') }, PlainPage({ brand, title: t('welcome.botherTitle'), intro: t('welcome.botherIntro'), tools: Button(t('nav.signOut'), { variant: 'ghost', icon: 'log-out' }) }, Text({}, t('styleguide.cardText')))),
  Card({ title: t('styleguide.boardSketch') }, BoardSketch({ label: t('welcome.sketch.label'), columns: [{ label: t('box.ours.label'), color: 'purple' }, { label: t('box.waiting.label'), color: 'green' }], lanes: [{ label: t('welcome.sketch.member1'), cells: [[[{ label: t('welcome.sketch.high'), color: 'red' }], []], [[]]] }] })),
  Block(Text({ muted: true, small: true }, t('styleguide.shellNote'))),
];
