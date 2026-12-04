// The organisms: the large regions of a screen, with sample content.

import { t } from '../i18n.ts';
import { sampleDock, sampleEmail, sampleHeader } from './samples.ts';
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
import { KanbanCard, KanbanPending } from '../ui/molecules/kanban-card.ts';
import { Message } from '../ui/molecules/message.ts';
import { Panel } from '../ui/molecules/panel.ts';
import { AuthPanel } from '../ui/organisms/auth-panel.ts';
import { KanbanColumn, KanbanView } from '../ui/organisms/kanban.ts';
import { MailboxView } from '../ui/organisms/mailbox.ts';
import { Columns } from '../ui/organisms/page.ts';
import { Reading } from '../ui/organisms/reading.ts';
import { ClosedDock } from '../ui/organisms/reply-dock.ts';

const mailboxCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.mailbox') },
    MailboxView({
      title: t('box.todo.label'), count: 2, meta: t('mailbox.fetchedAt', { time: '08:13' }), action: Button(t('mailbox.refresh'), { variant: 'ghost', icon: 'refresh-cw', iconOnly: true }),
      items: [sampleEmail({ current: true }), sampleEmail({ from: 'Marc Dubois', subject: t('styleguide.sample.subject3') })],
      empty: EmptyState(t('box.todo.empty'), { icon: 'mail' }), idle: EmptyState(t('mailbox.select'), { icon: 'mail' }), backHref: '#', backLabel: t('mailbox.back'),
      detail: Reading({ header: sampleHeader(), dock: sampleDock() },
        Message(Prose(t('styleguide.sample.body'))),
        Panel({ icon: 'check', title: t('reply.sentTitle'), meta: '08:13', badges: [Badge(t('reply.edited'), 'neutral')], facts: [[t('composer.to'), 'claire@client.example'], [t('reply.why'), t('composer.reasonPlaceholder')]] }, RichText(t('styleguide.sample.rich'))),
      ),
    }),
    Block(ClosedDock(t('composer.closedNone'), Button(t('composer.replyAnyway'), { size: 'small', icon: 'reply' }))),
  );

/** A board seen as a kanban: a few cards in its columns, one of them empty, one with more to show. */
const kanbanCard = (): HTMLDivElement => {
  const card = (from: string, date: string, subject: string, tags: Child[] = []) => KanbanCard({ from, date, subject, snippet: t('styleguide.sample.snippet'), tags });
  return Card({ title: t('styleguide.kanban') },
    KanbanView({
      title: t('styleguide.sample.board'), count: 4, action: Button(t('boards.showList'), { variant: 'ghost', icon: 'list', iconOnly: true }),
      columns: [
        KanbanColumn({ title: t('box.todo.label'), count: 23, empty: t('boards.columnEmpty'), cards: [card('Claire Martin', '09:30', t('styleguide.sample.subject'), [ValueChip(t('attributes.color.red'), { color: 'red', small: true })]), card('Marc Dubois', '3 Dec', t('styleguide.sample.subject2'))], more: Button(t('boards.showMore', { count: 20 }), { variant: 'ghost', size: 'small', block: true }) }),
        KanbanColumn({
          title: t('box.sent.label'), count: 1, empty: t('boards.columnEmpty'), cards: [card('Paul Lambert', '2 Dec', t('styleguide.sample.subject3'), [Badge(t('mailbox.draft'), 'neutral')])],
          pending: KanbanPending(card('Marc Dubois', '3 Dec', t('styleguide.sample.subject2')),
            Button(t('boards.replyWith', { prompt: 'Quote' }), { variant: 'ai', icon: 'sparkles', block: true }), Button(t('boards.writeMyself'), { icon: 'pen-line', block: true }), Button(t('common.cancel'), { variant: 'ghost', block: true })),
        }),
        KanbanColumn({ title: t('box.none.label'), count: 0, empty: t('boards.columnEmpty'), cards: [] }),
        KanbanColumn({ title: t('box.ignored.label'), count: 0, empty: t('boards.columnEmpty'), cards: [] }),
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
  Card({ title: t('styleguide.columns') }, Columns(Card({}, Text({}, t('styleguide.cardText'))), Card({ title: t('prompts.corrections') }, Text({ muted: true, small: true }, t('prompts.noCorrections'))))),
  authPanelCard(brand),
  Block(Text({ muted: true, small: true }, t('styleguide.shellNote'))),
];
