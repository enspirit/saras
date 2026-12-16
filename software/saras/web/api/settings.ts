// Settings: who is signed in, their own settings, and those of their organisation. PUT /settings
// and PUT /organization each carry several operations of tests/operations, one per field sent.
import type { Profile } from '../../shared/member.ts';
import type { WorkflowKey } from '../../shared/workflow.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

export const readMe = (): Promise<Profile> => api<Profile>('GET', '/me');
export const chooseLanguage = operation({ name: 'ChooseLanguage', call: (language: string) => api('PUT', '/settings', { language }) });
/** SetOwnName and SetSignature. */
export const changeOwnSettings = operation({ name: 'ChangeOwnSettings', forgets: ['attributes'], call: (settings: { name: string; signature: string }) => api('PUT', '/settings', settings) });

/** RenameOrganization, ChooseWriting, SetOrganizationModel, and SetOrganizationKey when a key is given: one per field sent. */
export const changeOrganizationSettings = operation({ name: 'ChangeOrganizationSettings', call: (settings: Record<string, unknown>) => api('PUT', '/organization', settings) });
/** The words of every step change at once: who is signed in is read again, and says the workflow (session.ts). */
export const chooseWorkflow = operation({ name: 'ChooseWorkflow', call: (workflow: WorkflowKey) => api('PUT', '/organization', { workflow }) });
export const setOrganizationKey = operation({ name: 'SetOrganizationKey', call: (openrouterKey: string) => api('PUT', '/organization', { openrouterKey }) });
export const removeOrganizationKey = operation({ name: 'RemoveOrganizationKey', call: () => api('PUT', '/organization', { openrouterKey: '' }) });
/** What a mailbox is asked changes with it, and is said by the cases, which are read again. */
export const choosePuttingBack = operation({ name: 'ChoosePuttingBack', call: (putsBack: boolean) => api('PUT', '/organization', { putsBack }) });
