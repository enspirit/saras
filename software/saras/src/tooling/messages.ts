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
  'auth.keyOnly': 'This key opens nothing: it was revoked, it expired, or it never was.',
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
  'mailboxes.noLongerYours': 'You may no longer use this mailbox.',
  'mailboxes.serversRequired': 'IMAP and SMTP servers and ports are required.',
  'mailboxes.passwordRequired': 'Password required.',
  'mailboxes.connectionFailed': 'Could not connect: {detail}',
  'mailboxes.notDirectTls': 'Could not connect: a server does not start in TLS on that port. Untick "Direct TLS" for it: the connection is then upgraded with STARTTLS, as on ports 587 and 143.',
  'oauth.notConfigured': 'This OAuth provider is not configured on this server.',
  'oauth.denied': 'Authorisation refused ({detail}).',
  'oauth.expired': 'The OAuth session expired, start again.',
  'oauth.failed': 'Connection failed: {detail}',
  'oauth.partialGrant': 'Access was granted only in part. Start again and tick every permission asked: reading the mailbox, and creating and sending replies.',
  'sync.fetchFailed': 'Could not read the mailbox: check its servers, its password and its folder, then fetch again.',
  'sync.folderTooLarge': 'This mailbox receives or holds more emails than can be listed at once: the most recent are fetched, older ones may be missing. Fetch fewer days, or watch a smaller folder.',
  'sync.someNotRead': 'The mail host did not hand over {count} of the emails asked for: they are fetched when the folder is read again.',
  'sync.hostAsksToWait': 'The mail host asks to wait: this mailbox is fetched again after {until, time, short}.',
  'sync.prepareFailed': 'Could not prepare a proposal: {detail}',
  'mailboxes.adminOnly': 'A shared mailbox is managed by administrators.',
  'mailboxes.sharedByAdministrators': 'Only administrators share a mailbox with the organisation.',
  'mailboxes.alreadyConnected': 'This mailbox is already connected, here or in another organisation.',
  'mailboxes.otherMailbox': 'You signed in to another mailbox than the one to renew.',
  'mailboxes.renewAtHost': 'Access to this mailbox is renewed by signing in at its host.',
  'organization.invalidWriting': 'Unknown way of preparing replies.',
  'organization.invalidWorkflow': 'Unknown workflow.',
  'organization.invalidFurnishing': 'Unknown attribute to start with.',
  'organization.invalidPuttingBack': 'Putting back in the inbox is chosen or not.',
  'organization.invalidBoardKeys': 'Giving keys to AI agents is allowed or not.',
  'organization.nameMismatch': 'This is not the name of the organisation.',
  'organization.notFound': 'Organisation not found.',
  'mailboxes.folderRequired': 'Choose the folder to watch.',
  'mailboxes.unknownFolder': 'This folder does not exist in the mailbox.',
  'mailboxes.archivesOnItsOwn': 'This mailbox archives in its own folder.',
  'mailboxes.archiveIsWatched': 'Choose another folder to archive in than the one watched.',
  'mailboxes.foldersFailed': 'Could not list the folders: {detail}',

  // Prompts and emails
  'attributes.notFound': 'Property not found.',
  'attributes.nameRequired': 'A property needs a name.',
  'attributes.valuesRequired': 'A choice needs at least two values.',
  'attributes.systemFixed': 'The name and the values of a pre-configured property are fixed.',
  'attributes.valueUnknown': 'This is not a value of the property.',
  'boards.notFound': 'Board not found.',
  'boards.nameRequired': 'A board needs a name.',
  'boards.sharedByAdministrators': 'Only administrators share a board with the organisation.',
  'boards.notYours': 'A shared board is managed by administrators.',
  'boards.splitUnknown': 'A board splits by a property of the organisation.',
  'boards.splitKanbanByStep': 'Split by where a conversation stands, sub-boards are lists.',
  'boardKeys.notAllowed': 'The administrators of this organisation do not allow AI agents.',
  'boardKeys.paused': 'The board of this key changed: whoever made the key must confirm it, under Settings.',
  'boardKeys.notFound': 'No such key.',
  'boardKeys.nameRequired': 'A key needs a name: that of the agent it is for.',
  'boardKeys.invalidDays': 'A key is good for 1 to 365 days.',
  'boardKeys.invalidAttributes': 'An agent may set properties of the organisation, and not where a conversation stands.',
  'boardKeys.notSettable': 'This key does not let its agent set this property.',
  'boardKeys.outside': 'No such conversation on the board of this key.',
  'boardKeys.draftWaiting': 'A member is writing a reply to this conversation: it is left as it is.',
  'rules.notFound': 'No such line in the sorting rules.',
  'rules.noSuchRule': 'No such rule.',
  'rules.invalidPattern': 'A sender is an address, a domain (@example.com) or a pattern with * before the @ of one domain.',
  'rules.invalidSentTo': 'Who an email was sent to is an address, a domain (@example.com) or a pattern with * before the @ of one domain.',
  'rules.invalidSubject': 'Words of a subject are something, of 200 characters at most, besides Re: or Fwd:.',
  'rules.personOrNot': 'What a person wrote is neither a newsletter nor sent by a machine: say one of them.',
  'rules.speaksOfNothing': 'Say what a line speaks of: who wrote, words of the subject, who it was sent to, newsletters, what a machine sent, what a person wrote, an email with a file, or several.',
  'rules.forwardAtStartOnly': 'Only a rule on a conversation that starts may speak of files or forward an email.',
  'rules.invalidForward': 'Forward to an email address.',
  'rules.invalidGives': 'A line gives a step of the workflow, but not the one to sort unless the conversation rests, and values of the properties of the organisation.',
  'rules.invalidEffect': 'A case says what becomes of the emails in their mailbox: marked read, archived or deleted; no other rule says so.',
  'rules.invalidDays': 'A rule on a conversation that stays in a step says for how many days, and a case may: a whole number, from 1 to 365; no other rule says any.',
  'rules.invalidHours': 'A case may say for how many hours instead of days: a whole number, from 1 to 168, and no days then; no other rule says hours.',
  'rules.invalidHaving': 'A case, or a rule on a conversation that stays in a step, asks values of properties of the organisation, one at least for each it names; no other rule asks any.',
  'rules.invalidSteps': 'A rule on a conversation somebody writes in again or that rests in a step, and a case, name the steps their conversation stands in, one at least; a rule on a conversation that starts names none.',
  'rules.invalidEvent': 'A rule answers a conversation that starts, one somebody writes in again or one that rests, or is a case of what becomes of the emails.',
  'rules.givesNothing': 'Say what a line gives: where its conversations go, or a value of a property.',
  'rules.everyMailboxByAdministrators': 'Only administrators write a line for every mailbox.',
  'prompts.notFound': 'Prompt not found.',
  'prompts.incomplete': 'A name is required, and a text or instructions.',
  'emails.notFound': 'Email not found.',
  'emails.invalidStatus': 'Invalid status.',
  'emails.selectionInvalid': 'Choose the emails to act on: those ticked (at most {max}), or all of a box or a board.',
  'emails.notReplyable': 'No reply can be written while the email stands where it does.',
  'emails.alreadyHandled': 'A reply has already been handled for this email.',
  'emails.attachmentNotFound': 'This file is no longer in the mailbox.',
  'emails.attachmentsNotRead': 'The files of this kind of mailbox cannot be opened from here yet.',
  'emails.attachmentFailed': 'Could not read the file from the mailbox: {detail}',
  'emails.contentErased': 'The content of this email has been erased (retention period exceeded).',
  'emails.titleTooLong': 'A title holds 200 characters at most.',
  'emails.mergeInvalid': 'Choose at least two conversations to merge.',
  'emails.mergeOneMailbox': 'Only conversations of the same mailbox can be merged.',
  'emails.mergeLeaving': 'A reply in one of these conversations is leaving: take it back first, or wait until it left.',
  'emails.readInvalid': 'Say whether the emails are read or unread.',
  'reply.empty': 'The reply is empty.',
  'assist.nothingWritten': 'Write something first: there is nothing to check or improve.',
  'assist.invalidAction': 'Unknown kind of assistance.',
  'reply.noRecipient': 'At least one recipient is required.',
  'reply.invalidAddress': 'Invalid address: {address}',
  'reply.sendFailed': 'Could not send: {detail}',
  'reply.leaving': 'A reply to this email is leaving: take it back first, or wait until it left.',
  'reply.notLeaving': 'No reply to this email is leaving: it left already, or was taken back.',
  'reply.notYours': 'Only who sent this reply takes it back, or has it leave now.',
  'reply.left': 'Too late: this reply is being sent.',
  'reply.notDelivered': 'The mailbox did not send this reply.',
  'reply.mayHaveLeft': 'The server stopped while this reply was being sent: it may have left. Look at what the mailbox sent before sending it again.',
  'files.nameRequired': 'A file needs a name.',
  'files.empty': 'This file is empty, or could not be read.',
  'files.tooMany': 'A message carries {count} files at most.',
  'files.tooLarge': 'Too large: the files of a message are {megabytes} MB at most, all together.',
  'files.notFound': 'No such file waits to be sent.',
  'files.refusedAsTooLarge': 'The mailbox refused this message as too large. Remove a file, then send it again.',
  'newEmail.empty': 'Nothing is written of this email yet.',
  'newEmail.noSubject': 'A new email needs a subject.',
  'newEmail.leaving': 'This email is leaving: take it back first, or wait until it left.',
  'newEmail.notLeaving': 'This email is not leaving: it left already, or was taken back.',
  'newEmail.left': 'Too late: this email is being sent.',
  'newEmail.notFound': 'This email is no longer being written: it left, or was discarded.',
  'newEmail.notDelivered': 'The mailbox did not send this email.',
  'newEmail.mayHaveLeft': 'The server stopped while this email was being sent: it may have left. Look at what the mailbox sent before sending it again.',

  // LLM
  'llm.turnedOff': 'This organisation chose to use no AI.',
  'llm.noKey': 'No OpenRouter key configured. Add one in Settings.',
  'llm.unreachable': 'OpenRouter cannot be reached ({detail}).',
  'llm.keyRefused': 'OpenRouter refused the key. Check it in Settings.',
  'llm.noCredit': 'Not enough OpenRouter credit.',
  'llm.noZdrProvider': 'No provider of the model "{model}" guarantees zero data retention (ZDR). Choose another model in Settings. {detail}',
  'llm.rateLimited': 'OpenRouter rate limit reached, try again in a moment.',
  'llm.failed': 'OpenRouter error ({status}). {detail}',
  'llm.emptyAnswer': 'The model returned an empty answer.',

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
  const message = MESSAGES[code].replace(/\{(\w+)(?:,[^{}]*)?\}/g, (_, name: string) => String(params[name] ?? '')).trim();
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
