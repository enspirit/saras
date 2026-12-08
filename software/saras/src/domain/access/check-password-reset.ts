// CheckPasswordReset — observation: a visitor opens a link to a new password and is told whose
// address it is for.
import { operation } from '../operation.ts';
import { withGuessingBrake } from './guessing-brake.ts';
import { memberOfLink } from './reset-password.ts';

export const checkPasswordReset = operation({
  name: 'CheckPasswordReset',
  call: (world, origin: string, token: unknown): Promise<{ email: string }> => withGuessingBrake(world, origin, async () => ({ email: (await memberOfLink(world, token)).email })),
});
