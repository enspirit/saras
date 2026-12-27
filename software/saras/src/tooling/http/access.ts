// Routes: getting in, getting out, and leaving for good. The operations are in domain/access;
// those a visitor may attempt are braked against guessing, per origin.
import type { Response } from 'express';
import type { Admitted } from '../../../shared/access.ts';
import type { LookAsked } from '../../../shared/member.ts';
import { acceptInvitation } from '../../domain/access/accept-invitation.ts';
import type { Admission } from '../../domain/access/admit.ts';
import { changePassword } from '../../domain/access/change-password.ts';
import { checkInvitation } from '../../domain/access/check-invitation.ts';
import { checkPasswordReset } from '../../domain/access/check-password-reset.ts';
import { createOrganization } from '../../domain/access/create-organization.ts';
import { deleteOrganization } from '../../domain/access/delete-organization.ts';
import { deleteOwnAccount } from '../../domain/access/delete-own-account.ts';
import { giveSecondFactor } from '../../domain/access/give-second-factor.ts';
import { requestPasswordReset } from '../../domain/access/request-password-reset.ts';
import { chooseOrganization } from '../../domain/access/choose-organization.ts';
import { lookIn } from '../../domain/access/look-in.ts';
import { joinOrganization } from '../../domain/access/join-organization.ts';
import { leaveOrganization } from '../../domain/access/leave-organization.ts';
import { resetPassword } from '../../domain/access/reset-password.ts';
import { signIn } from '../../domain/access/sign-in.ts';
import { signOut } from '../../domain/access/sign-out.ts';
import { startOrganization } from '../../domain/access/start-organization.ts';
import { tellVisitors } from '../../domain/access/tell-visitors.ts';
import { run } from '../../domain/operation.ts';
import { actorOf, done, originOf } from './route.ts';
import type { Handle, Http, Route } from './route.ts';
import { endSession, forgetSignIn, keepSignIn, readCookie, startSession } from './session.ts';

const visitors: Handle = async ({ world }, _req, res) => void res.json(await run(world, tellVisitors));

/** Tells how far the person got: signed in, with their session, or asked for their second factor, with the sign-in that waits. */
function admitted(http: Http, res: Response, admission: Admission, status = 200): void {
  if ('session' in admission) startSession(http, res, admission.session);
  else keepSignIn(http, res, admission.waiting);
  const told: Admitted = 'session' in admission ? { ok: true } : { ok: true, secondFactor: admission.asked };
  res.status(status).json(told);
}

const signUp: Handle = async (http, req, res) => admitted(http, res, await run(http.world, createOrganization, originOf(req), req.body), 201);

const checkInvitationLink: Handle = async ({ world }, req, res) => void res.json(await run(world, checkInvitation, originOf(req), req.body.token));

const join: Handle = async (http, req, res) => admitted(http, res, await run(http.world, acceptInvitation, originOf(req), req.body), 201);

const logIn: Handle = async (http, req, res) => admitted(http, res, await run(http.world, signIn, originOf(req), req.body));

const secondFactor: Handle = async (http, req, res) => {
  const { session, recoveryCodes } = await run(http.world, giveSecondFactor, originOf(req), readCookie(req, 'signin'), req.body.code);
  forgetSignIn(http, res);
  startSession(http, res, session);
  res.json({ ok: true, recoveryCodes } satisfies Admitted);
};

const askPasswordReset: Handle = async ({ world }, req, res) => {
  await run(world, requestPasswordReset, req.body.email);
  done(res);
};

const checkResetLink: Handle = async ({ world }, req, res) => void res.json(await run(world, checkPasswordReset, originOf(req), req.body.token));

const chooseNewPassword: Handle = async ({ world }, req, res) => {
  await run(world, resetPassword, originOf(req), req.body);
  done(res);
};

const logOut: Handle = async (http, req, res) => {
  await run(http.world, signOut, req.user.sid);
  endSession(http, res);
  done(res);
};

const newPassword: Handle = async ({ world }, req, res) => {
  await run(world, changePassword, originOf(req), actorOf(req), req.user.sid, req.body);
  done(res);
};

const leave: Handle = async (http, req, res) => {
  await run(http.world, deleteOwnAccount, originOf(req), actorOf(req), req.body);
  endSession(http, res);
  done(res);
};

const dissolve: Handle = async (http, req, res) => {
  await run(http.world, deleteOrganization, originOf(req), actorOf(req), req.body);
  endSession(http, res);
  done(res);
};

// What a person does of their memberships: each is given as the specification says, and acts on the session that asks.
const joinWithAccount: Handle<{ token: string }> = async ({ world }, req, res, { token }) => {
  await run(world, joinOrganization, originOf(req), actorOf(req), req.user.sid, token);
  res.status(201).json({ ok: true });
};

const start: Handle<{ name?: string }> = async ({ world }, req, res, { name }) => {
  await run(world, startOrganization, actorOf(req), req.user.sid, name);
  res.status(201).json({ ok: true });
};

const choose: Handle<{ id: number }> = async ({ world }, req, res, { id }) => {
  await run(world, chooseOrganization, actorOf(req), req.user.sid, id);
  done(res);
};

const look: Handle<LookAsked> = async ({ world }, req, res, asked) => void res.json(await run(world, lookIn, actorOf(req), asked));

const leaveOne: Handle<{ password?: string }> = async ({ world }, req, res, given) => {
  await run(world, leaveOrganization, originOf(req), actorOf(req), req.user.sid, given);
  done(res);
};

export const ACCESS: Route[] = [
  { method: 'get', path: '/public', handle: visitors, needs: 'nothing' },
  { method: 'post', path: '/auth/signup', handle: signUp, needs: 'nothing' },
  { method: 'post', path: '/invitations/check', handle: checkInvitationLink, needs: 'nothing' },
  { method: 'post', path: '/invitations/accept', handle: join, needs: 'nothing' },
  { method: 'post', path: '/auth/login', handle: logIn, needs: 'nothing' },
  { method: 'post', path: '/auth/second-factor', handle: secondFactor, needs: 'nothing' },
  { method: 'post', path: '/auth/password-reset', handle: askPasswordReset, needs: 'nothing' },
  { method: 'post', path: '/auth/password-reset/check', handle: checkResetLink, needs: 'nothing' },
  { method: 'put', path: '/auth/password-reset', handle: chooseNewPassword, needs: 'nothing' },
  { method: 'post', path: '/auth/logout', handle: logOut },
  { method: 'put', path: '/auth/password', handle: newPassword },
  { method: 'delete', path: '/me', handle: leave },
  { operation: 'JoinOrganization', handle: joinWithAccount },
  { operation: 'StartOrganization', handle: start },
  { operation: 'ChooseOrganization', handle: choose },
  { operation: 'LookIn', handle: look },
  { operation: 'LeaveOrganization', handle: leaveOne },
  { method: 'delete', path: '/organization', handle: dissolve },
];
