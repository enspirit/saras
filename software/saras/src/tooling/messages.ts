/**
 * Everything the server tells a user, as a code plus parameters. The text here is the English
 * default; the interface translates the code (key `server.<code>` of its translation files)
 * and falls back to this text when it has no translation.
 */
export const MESSAGES = {
  // Requests
  'request.jsonRequired': 'Content-Type application/json is required.',
  'request.unknownRoute': 'Unknown route.',
  'request.tooManyAttempts': 'Too many attempts, try again in a few minutes.',
  'request.invalid': 'This request is not what the operation takes, at {at}.',
  'request.sameMoment': 'Someone did the same just before you: look at what is there now, then try again.',
  'error.internal': 'Internal server error.',

  // Accounts of the application
  'auth.signedOut': 'Not signed in.',
  'auth.adminOnly': 'Reserved for administrators.',
  'auth.operatorOnly': 'Reserved for the operators of this installation.',
  'auth.softwareOnly': 'Reserved for the software of this server.',
  'auth.invalidCredentials': 'Wrong email or password.',
  'auth.wrongPassword': 'This is not your current password.',
  'auth.wrongCode': 'This code is not the right one, or was already used.',
  'auth.signInExpired': 'This sign-in took too long: start again with your password.',
  'auth.resetInvalid': 'This link is no longer valid: ask for a new one.',
  'auth.resetNotByEmail': 'This server sends no email: ask an administrator for a link to a new password.',
  'auth.invalidEmail': 'Invalid email address.',
  'auth.passwordTooShort': 'Password: 10 characters minimum.',
  'auth.emailTaken': 'An account already exists with this address.',
  'auth.signupClosed': 'Sign-up is closed: ask an administrator for an invitation.',
  'invitation.invalid': 'Invalid or expired invitation. Ask your administrator for a new one.',
  'invitation.forAnother': 'This invitation is for another address than the one you are signed in with.',
  'members.notFound': 'User not found.',
  'members.cannotDeleteSelf': 'Your own account is deleted from your settings.',
  'members.invalidRole': 'Invalid role.',
  'members.lastAdmin': 'At least one administrator must remain.',
  'members.memberElsewhere': 'This person is also a member of another organisation: only they can reset their own access.',
  'members.alreadyMember': 'This person is already a member of the organisation.',
  'members.onlyOrganization': 'This is your only organisation: to leave it, delete your account.',
  'settings.invalidModel': 'Invalid model: expected "provider/model".',

  // Mailboxes
  'mailboxes.notFound': 'Mailbox not found.',
  'mailboxes.serversRequired': 'IMAP and SMTP servers and ports are required.',
  'mailboxes.passwordRequired': 'Password required.',
  'mailboxes.connectionFailed': 'Could not connect: {detail}',
  'mailboxes.notDirectTls': 'Could not connect: a server does not start in TLS on that port. Untick "Direct TLS" for it: the connection is then upgraded with STARTTLS, as on ports 587 and 143.',
  'oauth.notConfigured': 'This OAuth provider is not configured on this server.',
  'oauth.denied': 'Authorisation refused ({detail}).',
  'oauth.expired': 'The OAuth session expired, start again.',
  'oauth.failed': 'Connection failed: {detail}',
  'oauth.partialGrant': 'Access was granted only in part. Start again and tick every permission asked: reading the mailbox, and creating and sending replies.',
  'sync.fetchFailed': 'Could not read the mailbox: {detail}',
  'sync.prepareFailed': 'Could not prepare a proposal: {detail}',
  'mailboxes.adminOnly': 'A shared mailbox is managed by administrators.',
  'mailboxes.sharedByAdministrators': 'Only administrators share a mailbox with the organisation.',
  'mailboxes.alreadyConnected': 'This mailbox is already connected, here or in another organisation.',
  'mailboxes.otherMailbox': 'You signed in to another mailbox than the one to renew.',
  'mailboxes.renewAtHost': 'Access to this mailbox is renewed by signing in at its host.',
  'organization.invalidWriting': 'Unknown way of preparing replies.',
  'organization.nameMismatch': 'This is not the name of the organisation.',
  'organization.notFound': 'Organisation not found.',
  'mailboxes.folderRequired': 'Choose the folder to watch.',
  'mailboxes.unknownFolder': 'This folder does not exist in the mailbox.',
  'mailboxes.foldersFailed': 'Could not list the folders: {detail}',

  // Prompts and emails
  'attributes.notFound': 'Attribute not found.',
  'attributes.nameRequired': 'An attribute needs a name.',
  'attributes.valuesRequired': 'A choice needs at least two values.',
  'attributes.ruleRequired': 'An attribute decided by a rule needs its rule.',
  'attributes.ruleInvalid': 'The rule cannot be read: {detail}',
  'attributes.systemFixed': 'The name and the values of a pre-configured attribute are fixed.',
  'attributes.valueUnknown': 'This is not a value of the attribute.',
  'attributes.deciderUnknown': 'Unknown way of deciding an attribute.',
  'boards.notFound': 'Board not found.',
  'boards.nameRequired': 'A board needs a name.',
  'boards.sharedByAdministrators': 'Only administrators share a board with the organisation.',
  'boards.notYours': 'A shared board is managed by administrators.',
  'prompts.notFound': 'Prompt not found.',
  'prompts.incomplete': 'Name and instructions are required.',
  'emails.notFound': 'Email not found.',
  'emails.invalidStatus': 'Invalid status.',
  'emails.selectionInvalid': 'Choose the emails to act on: those ticked (at most {max}), or all of a box or a board.',
  'emails.notReplyable': 'No reply can be written while the email stands where it does.',
  'emails.alreadyHandled': 'A reply has already been handled for this email.',
  'emails.attachmentNotFound': 'This file is no longer in the mailbox.',
  'emails.attachmentsNotRead': 'The files of this kind of mailbox cannot be opened from here yet.',
  'emails.attachmentFailed': 'Could not read the file from the mailbox: {detail}',
  'emails.contentErased': 'The content of this email has been erased (retention period exceeded).',
  'reply.empty': 'The reply is empty.',
  'assist.nothingWritten': 'Write something first: there is nothing to check or improve.',
  'assist.invalidAction': 'Unknown kind of assistance.',
  'reply.noRecipient': 'At least one recipient is required.',
  'reply.invalidAddress': 'Invalid address: {address}',
  'reply.sendFailed': 'Could not send: {detail}',
  'reply.draftFailed': 'Could not save the draft: {detail}',

  // LLM
  'llm.noKey': 'No OpenRouter key configured. Add one in Settings.',
  'llm.unreachable': 'OpenRouter cannot be reached ({detail}).',
  'llm.keyRefused': 'OpenRouter refused the key. Check it in Settings.',
  'llm.noCredit': 'Not enough OpenRouter credit.',
  'llm.noZdrProvider': 'No provider of the model "{model}" guarantees zero data retention (ZDR). Choose another model in Settings. {detail}',
  'llm.rateLimited': 'OpenRouter rate limit reached, try again in a moment.',
  'llm.failed': 'OpenRouter error ({status}). {detail}',
  'llm.emptyAnswer': 'The model returned an empty answer.',

  // Verdicts of the rule "Stands in" starts with, which sets automated mail aside
  'triage.unknownSender': 'Unknown sender.',
  'triage.ownMessage': 'Message sent by yourself.',
  'triage.alreadyAnswered': 'Already answered from your mail client.',
  'triage.automatedAddress': 'Automated address (no-reply, notification…).',
  'triage.autoSubmitted': 'Automated message (Auto-Submitted).',
  'triage.newsletter': 'Mailing list or newsletter.',
  'triage.bulk': 'Bulk mail.',
  'triage.replied': 'Replied by a member.',
} as const;

export type MessageCode = keyof typeof MESSAGES;
export type MessageParams = Record<string, string | number>;

/** A problem as the server words it: its code is one of the server's own. Told to the interface as a shared Problem. */
export interface ServerProblem {
  code: MessageCode;
  params: MessageParams;
  message: string;
}

export function problem(code: MessageCode, params: MessageParams = {}): ServerProblem {
  const message = MESSAGES[code].replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? '')).trim();
  return { code, params, message };
}

/** How a problem is kept in a text column. */
export const encodeProblem = (p: ServerProblem | null): string | null => (p ? JSON.stringify({ code: p.code, params: p.params }) : null);

/** Reads back what `encodeProblem` wrote. Anything else is ignored. */
export function decodeProblem(stored: string | null): ServerProblem | null {
  if (!stored) return null;
  try {
    const { code, params } = JSON.parse(stored) as { code?: string; params?: MessageParams };
    return code && code in MESSAGES ? problem(code as MessageCode, params || {}) : null;
  } catch {
    return null;
  }
}

/** The reason an email was sorted so is either free text (a rule's own words; the AI's, on emails it sorted when it did), or a code, stored with this prefix. */
const CODE_PREFIX = 'code:';
export const reasonCode = (code: MessageCode): string => `${CODE_PREFIX}${code}`;

/** Splits a stored triage reason into its text and, when it is a coded one, its code. */
export function readReason(stored: string): { text: string; code: MessageCode | null } {
  const code = stored.startsWith(CODE_PREFIX) ? stored.slice(CODE_PREFIX.length) : '';
  return code in MESSAGES ? { text: MESSAGES[code as MessageCode], code: code as MessageCode } : { text: stored, code: null };
}
