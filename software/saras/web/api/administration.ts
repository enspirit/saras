// Calls of the administration page: the figures of the installation, for its operators.
import type { Administration } from '../../shared/administration.ts';
import { api } from '../api.ts';

export const readAdministration = (): Promise<Administration> => api<Administration>('GET', '/administration');
