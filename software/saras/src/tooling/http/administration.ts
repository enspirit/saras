// Routes: the figures of the installation, for its operators. The observation is in
// domain/administration/get-administration.ts.
import { getAdministration } from '../../domain/administration/get-administration.ts';
import { run } from '../../domain/operation.ts';
import type { Handle, Route } from './route.ts';

const figures: Handle = async ({ world }, _req, res) => void res.json(await run(world, getAdministration, new Date()));

export const ADMINISTRATION: Route[] = [{ operation: 'GetAdministration', handle: figures, for: 'operators' }];
