import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';

/** Errors shared by the additive campaign 002 mutations. */
export type Campaign002MutationError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'UNKNOWN_PLAYER'
  | 'SCENARIO_NOT_CURRENT'
  | 'SCENARIO_NOT_EDITABLE'
  | 'SCENARIO_UNITS_NOT_EDITABLE'
  | 'INVALID_UNITS'
  | 'UNITS_REDUCTION_BLOCKED'
  | 'UNKNOWN_MARKET_CARD'
  | 'MARKET_CARD_ALREADY_OWNED'
  | 'MARKET_CARD_NOT_OWNED'
  | 'INSUFFICIENT_UNITS'
  | 'INVALID_EVASION_COUNTERS'
  | 'EVASION_SCENARIO_ONLY'
  | 'ELIMINATED_PLAYERS_EXPERT_ONLY'
  | 'INVALID_PLAYER_NUMBER'
  | 'ARTIFACT_NOT_ELIGIBLE'
  | 'ARTIFACT_ALREADY_PRESENT'
  | 'ARTIFACT_NOT_PRESENT'
  | 'INVALID_COLLECTION_ENTRY'
  | 'POWER_GEM_NOT_EDITABLE'
  | 'UNKNOWN_HERO'
  | 'SCENARIO_NOT_SUCCESSFUL'
  | 'NOT_LAST_SUCCESSFUL';

export type Campaign002MutationResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: Campaign002MutationError };
