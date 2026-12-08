// The security headers every answer carries: what the browser is told a page may run and style.
import type { HelmetOptions } from 'helmet';

/** What a page may run and style: our own files, and nothing written into the page. */
const POLICY = { defaultSrc: ["'self'"], styleSrc: ["'self'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'self'"] };

/**
 * The headers that keep an answer to itself, as helmet is asked for them: the policy above and
 * nothing of helmet's own; no framing, for the browsers that do not read the policy; HTTPS kept
 * once met, for this host only, since we cannot speak for the others of its domain. The rest is
 * what helmet sends unasked: no type guessed, no address told to where a link leads, nothing of
 * another origin reading a file or keeping a handle on a window.
 */
export const HEADERS: HelmetOptions = {
  contentSecurityPolicy: { useDefaults: false, directives: POLICY },
  xFrameOptions: { action: 'deny' },
  strictTransportSecurity: { maxAge: 31536000, includeSubDomains: false },
};
