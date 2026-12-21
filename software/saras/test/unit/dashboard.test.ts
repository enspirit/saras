// The administration page's figures, from the rows read: a table of cases per function, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { administrationOf, administratorFigures, countWithin, kpisOf, organizationFigures, withinDays } from '../../src/domain/administration/computations/dashboard.ts';
import type { MembershipRead, OrganizationRead } from '../../src/domain/administration/computations/dashboard.ts';

const DAY = 86_400_000;
const NOW = new Date('2026-12-07T12:00:00Z');
const ago = (days: number): Date => new Date(NOW.getTime() - days * DAY);

const org = (over: Partial<OrganizationRead> = {}): OrganizationRead => ({ id: 1, name: 'Acme', createdAt: ago(100), writing: 'none', hasKey: false, sharedMailboxes: 0, personalMailboxes: 0, prompts: 0, promptsWithAdvice: 0, repliesSent: 0, ...over });
const member = (over: Partial<MembershipRead> = {}): MembershipRead => ({ organizationId: 1, organization: 'Acme', userId: 1, name: '', email: 'someone@acme.example', role: 'user', joinedAt: ago(100), seenAt: null, ...over });

test('a moment is within the days before now when it is no older than them, and one that never came is not', () => {
  const cases: [Date | null, number, boolean][] = [
    [null, 30, false],
    [ago(0), 7, true],
    [ago(7), 7, true],
    [new Date(NOW.getTime() - 7 * DAY - 1), 7, false],
    [ago(29), 30, true],
    [ago(31), 30, false],
    [new Date(NOW.getTime() + DAY), 7, true],
  ];
  for (const [moment, days, expected] of cases) assert.equal(withinDays(moment, days, NOW), expected, `${moment?.toISOString()} within ${days}`);
});

test('countWithin counts the moments within the days, and skips those that never came', () => {
  assert.equal(countWithin([ago(1), ago(40), null, ago(30)], 30, NOW), 2);
  assert.equal(countWithin([], 30, NOW), 0);
});

test('an organisation counts its members and administrators, and when one of them was last seen there', () => {
  const memberships = [
    member({ userId: 1, role: 'admin', seenAt: ago(3) }),
    member({ userId: 2, seenAt: ago(1) }),
    member({ userId: 3, organizationId: 2, organization: 'Other', role: 'admin', seenAt: ago(50) }),
  ];
  const [acme, other, empty] = organizationFigures([org(), org({ id: 2, name: 'Other' }), org({ id: 3, name: 'Empty' })], memberships);
  assert.deepEqual([acme?.members, acme?.administrators, acme?.lastSeenAt], [2, 1, ago(1).toISOString()]);
  assert.deepEqual([other?.members, other?.administrators, other?.lastSeenAt], [1, 1, ago(50).toISOString()]);
  assert.deepEqual([empty?.members, empty?.lastSeenAt], [0, null], 'nobody is seen in an empty organisation');
});

test('an organisation tells its shared mailboxes and its personal ones apart', () => {
  const [figures] = organizationFigures([org({ sharedMailboxes: 2, personalMailboxes: 3 })], []);
  assert.deepEqual([figures?.sharedMailboxes, figures?.personalMailboxes], [2, 3]);
  assert.equal(figures && 'mailboxes' in figures, false, 'no single count hides the split');
});

test('an organisation tells its ready replies, and how many of them have advice for the AI', () => {
  const [figures] = organizationFigures([org({ prompts: 5, promptsWithAdvice: 2 })], []);
  assert.deepEqual([figures?.prompts, figures?.promptsWithAdvice], [5, 2]);
});

test('an organisation in which nobody was seen has no last sight, however many members it has', () => {
  const [figures] = organizationFigures([org()], [member({ userId: 1 }), member({ userId: 2 })]);
  assert.equal(figures?.lastSeenAt, null);
  assert.equal(figures?.members, 2);
});

test('only the administrators are told, each with the address they sign in with, and no other member', () => {
  const told = administratorFigures([
    member({ userId: 1, name: 'Léa', email: 'lea@acme.example', role: 'admin', joinedAt: ago(2) }),
    member({ userId: 2, name: 'Milo', email: 'milo@acme.example', role: 'user' }),
    member({ userId: 3, organizationId: 2, organization: 'Other', email: 'otto@other.example', role: 'admin', seenAt: ago(1) }),
  ]);
  assert.deepEqual(told, [
    { organizationId: 1, organization: 'Acme', id: 1, name: 'Léa', email: 'lea@acme.example', joinedAt: ago(2).toISOString(), lastSeenAt: null },
    { organizationId: 2, organization: 'Other', id: 3, name: '', email: 'otto@other.example', joinedAt: ago(100).toISOString(), lastSeenAt: ago(1).toISOString() },
  ]);
  assert.equal(told.some((a) => a.email === 'milo@acme.example'), false);
});

test('the headline figures count organisations, accounts and members made or active within their windows', () => {
  const organizations = [org({ createdAt: ago(5), sharedMailboxes: 1, personalMailboxes: 1, repliesSent: 4 }), org({ id: 2, createdAt: ago(60), sharedMailboxes: 1, repliesSent: 1 })];
  const memberships = [
    member({ userId: 1, seenAt: ago(2) }),
    member({ userId: 2, organizationId: 2, seenAt: ago(20) }),
    member({ userId: 3, organizationId: 2, seenAt: ago(90) }),
  ];
  const accounts = [ago(3), ago(10), ago(200)];
  assert.deepEqual(kpisOf(NOW, organizations, memberships, accounts), {
    organizations: 2,
    organizationsNew: 1,
    organizationsActive: 2,
    accounts: 3,
    accountsNew: 2,
    membersActive: 1,
    mailboxes: 3,
    repliesSent: 5,
  });
});

test('an installation with nothing in it shows nothing, and says so', () => {
  const figures = administrationOf(NOW, { organizations: [], memberships: [], accounts: [] });
  assert.equal(figures.generatedAt, NOW.toISOString());
  assert.deepEqual(figures.kpis, { organizations: 0, organizationsNew: 0, organizationsActive: 0, accounts: 0, accountsNew: 0, membersActive: 0, mailboxes: 0, repliesSent: 0 });
  assert.deepEqual([figures.organizations, figures.administrators], [[], []]);
});
