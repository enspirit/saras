// The session of a browser: the cookie that carries it, and how it is read.
import type { CookieOptions, Request, Response } from 'express';
import type { SignInInProgress } from '../../domain/access/state/second-factor.ts';
import type { Session } from '../../domain/access/state/sessions.ts';
import type { Http } from './route.ts';

const cookieOptions = ({ world }: Http): CookieOptions => ({ httpOnly: true, sameSite: 'lax', secure: world.config.secureCookies, path: '/' });

export function readCookie(req: Request, name: string): string | null {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

/** Has the browser keep a session just opened. */
export const startSession = (http: Http, res: Response, session: Session): void => void res.cookie('sid', session.id, { ...cookieOptions(http), maxAge: session.days * 86_400_000 });

/** Has the browser keep, for a few minutes, the sign-in that waits for a second factor. */
export const keepSignIn = (http: Http, res: Response, waiting: SignInInProgress): void => void res.cookie('signin', waiting.id, { ...cookieOptions(http), maxAge: waiting.minutes * 60_000 });

export const forgetSignIn = (http: Http, res: Response): void => void res.clearCookie('signin', cookieOptions(http));

/** Has the browser forget its session. */
export const endSession = (http: Http, res: Response): void => void res.clearCookie('sid', cookieOptions(http));
