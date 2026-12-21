// What a machine sent: mail nobody wrote by hand and nobody reads the answers to, which a sorting line may speak of (decision 0134).

/** The headers that say a machine sent an email, as a fetch keeps them. */
export interface MachineHeaders {
  autoSubmitted?: string;
  precedence?: string;
}

/** Who a machine writes as: an address nobody reads, or a service's own. */
const MACHINE_NAME = /^(no[-_.]?reply|do[-_.]?not[-_.]?reply|notifications?|mailer-daemon|postmaster)([-+_.].*)?$/;

/**
 * Whether a machine sent an email, with nobody to read an answer (decision 0134): it says it was generated or answers by itself
 * (`Auto-Submitted`, RFC 3834, anything but `no`), it is sent in bulk (`Precedence: bulk`, `junk` or `list`), or who it is from is
 * an address nobody reads (`no-reply@`, `notifications@`, `mailer-daemon@`…).
 */
export const isMachine = ({ autoSubmitted = '', precedence = '' }: MachineHeaders, fromAddr = ''): boolean =>
  (autoSubmitted.trim() !== '' && !/^no\b/i.test(autoSubmitted.trim())) || /^(bulk|junk|list)\b/i.test(precedence.trim())
  || MACHINE_NAME.test(fromAddr.trim().toLowerCase().split('@')[0] ?? '');
