// An organisation, and how it has proposals prepared.
import type { WorkflowKey } from '../../../shared/workflow.ts';

/** The tenant: who signs up creates one and administers it; everything else lives inside it. */
/** 'none': proposals on demand. 'fetch': one is prepared at fetch, to review here. Nothing is ever sent. */
export type Automation = 'none' | 'fetch';

export const AUTOMATIONS: readonly Automation[] = ['none', 'fetch'];

export interface OrganizationRow {
  id: number;
  name: string;
  /** What is prepared at fetch for the threads in our camp: nothing, or a proposal kept here. */
  automation: Automation;
  /** The workflow its threads are shown in: one of shared/workflow.ts. */
  workflow: WorkflowKey;
  /** The organisation's own OpenRouter key, sealed by the vault. */
  openrouter_key_enc: string | null;
  model: string | null;
  created_at: Date;
}
