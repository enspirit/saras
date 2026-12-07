// Routes: the figures of the installation, for its operators. The observation is in
// domain/observations/administration.ts.
import { administrationFigures } from '../../domain/observations/administration.ts';
import type { Handle, Route } from './route.ts';

const figures: Handle = async ({ world }, _req, res) => void res.json(await administrationFigures(world.db, new Date()));

export const ADMINISTRATION: Route[] = [{ operation: 'GetAdministration', handle: figures, for: 'operators' }];
