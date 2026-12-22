/**
 * Pure campaign-001 upgrade rules: persistent draft progress and the
 * BASIC/IMPROVED tier evaluation. No UI or persistence calls live here.
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  BASIC_UPGRADE_KEYS,
  TECH_UPGRADE_KEYS,
  type DraftResolution,
  type RedSkullBasicUpgradeType,
  type RedSkullTechUpgrade,
  type UpgradeDraftState,
} from './run-fields';

export type DraftKind = 'TECH' | 'BASIC';
export type DraftFailureReason =
  | 'DRAFT_NOT_OPEN'
  | 'DRAFT_FINALIZED'
  | 'UNKNOWN_PLAYER'
  | 'NOT_YOUR_TURN'
  | 'UNKNOWN_OPTION'
  | 'OPTION_UNAVAILABLE';

export type DraftResult = { ok: true; run: CampaignRun } | { ok: false; reason: DraftFailureReason };

const TERMINAL_STATUSES = ['COMPLETED', 'ABANDONED', 'LOST'] as const;

function draftKey(kind: DraftKind): 'techUpgrade' | 'basicUpgrade' {
  return kind === 'TECH' ? 'techUpgrade' : 'basicUpgrade';
}

function optionsFor(kind: DraftKind): readonly string[] {
  return kind === 'TECH' ? TECH_UPGRADE_KEYS : BASIC_UPGRADE_KEYS;
}

function withDraft(run: CampaignRun, kind: DraftKind, draft: UpgradeDraftState): CampaignRun {
  return { ...run, drafts: { ...run.drafts, [draftKey(kind)]: draft } };
}

export function openDraft(run: CampaignRun, kind: DraftKind): CampaignRun {
  const existing = run.drafts?.[draftKey(kind)];
  if (existing) return run;

  const turnOrder = run.players.map((player) => player.playerNumber);
  const resolutions: Record<number, DraftResolution> = {};
  turnOrder.forEach((playerNumber) => {
    resolutions[playerNumber] = { status: 'UNRESOLVED' };
  });

  return withDraft(run, kind, { kind, turnOrder, resolutions, finalized: false });
}

export function openDraftAfterSuccess(run: CampaignRun, scenarioKey: string): CampaignRun {
  if (scenarioKey === 'scenario1') return openDraft(run, 'TECH');
  if (scenarioKey === 'scenario2') return openDraft(run, 'BASIC');
  return run;
}

export function currentDraftPlayer(run: CampaignRun, kind: DraftKind): number | undefined {
  const draft = run.drafts?.[draftKey(kind)];
  if (!draft || draft.finalized) return undefined;
  return draft.turnOrder.find((playerNumber) => draft.resolutions[playerNumber]?.status === 'UNRESOLVED');
}

function selectedValues(draft: UpgradeDraftState): string[] {
  return Object.values(draft.resolutions)
    .filter((resolution): resolution is { status: 'SELECTED'; value: string } => resolution.status === 'SELECTED')
    .map((resolution) => resolution.value);
}

function finalizeDraft(run: CampaignRun, kind: DraftKind, draft: UpgradeDraftState): CampaignRun {
  const complete = draft.turnOrder.every((playerNumber) => draft.resolutions[playerNumber]?.status !== 'UNRESOLVED');
  if (!complete) return withDraft(run, kind, draft);

  const players = run.players.map((player): PlayerData => {
    const resolution = draft.resolutions[player.playerNumber];
    if (resolution?.status !== 'SELECTED') return player;
    if (kind === 'TECH') {
      return { ...player, techUpgrade: resolution.value as RedSkullTechUpgrade };
    }
    return {
      ...player,
      basicUpgrade: { type: resolution.value as RedSkullBasicUpgradeType, tier: 'BASIC' },
    };
  });

  return { ...withDraft(run, kind, { ...draft, finalized: true }), players };
}

function validateTurn(
  run: CampaignRun,
  kind: DraftKind,
  playerNumber: number,
  value?: string,
): { ok: true; draft: UpgradeDraftState } | { ok: false; reason: DraftFailureReason } {
  const draft = run.drafts?.[draftKey(kind)];
  if (!draft) return { ok: false, reason: 'DRAFT_NOT_OPEN' };
  if (draft.finalized) return { ok: false, reason: 'DRAFT_FINALIZED' };
  if (!draft.turnOrder.includes(playerNumber)) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  if (currentDraftPlayer(run, kind) !== playerNumber) return { ok: false, reason: 'NOT_YOUR_TURN' };

  if (value !== undefined) {
    if (!optionsFor(kind).includes(value)) return { ok: false, reason: 'UNKNOWN_OPTION' };
    if (selectedValues(draft).includes(value)) return { ok: false, reason: 'OPTION_UNAVAILABLE' };
  }

  return { ok: true, draft };
}

export function selectDraftOption(
  run: CampaignRun,
  kind: DraftKind,
  playerNumber: number,
  value: string,
): DraftResult {
  const valid = validateTurn(run, kind, playerNumber, value);
  if (!valid.ok) return { ok: false, reason: valid.reason };

  const draft: UpgradeDraftState = {
    ...valid.draft,
    resolutions: { ...valid.draft.resolutions, [playerNumber]: { status: 'SELECTED', value } },
  };
  return { ok: true, run: finalizeDraft(run, kind, draft) };
}

export function skipDraftOption(run: CampaignRun, kind: DraftKind, playerNumber: number): DraftResult {
  const valid = validateTurn(run, kind, playerNumber);
  if (!valid.ok) return { ok: false, reason: valid.reason };

  const draft: UpgradeDraftState = {
    ...valid.draft,
    resolutions: { ...valid.draft.resolutions, [playerNumber]: { status: 'SKIPPED' } },
  };
  return { ok: true, run: finalizeDraft(run, kind, draft) };
}

export function rewardUpgradeEligiblePlayers(run: CampaignRun): number[] {
  if (run.campaignDifficulty !== 'EXPERT') {
    return run.players.map((player) => player.playerNumber);
  }
  return run.players
    .filter((player) => player.currentHp !== 0)
    .map((player) => player.playerNumber);
}

function rewardUpgradeValue(player: PlayerData, kind: DraftKind): string | undefined {
  return kind === 'TECH' ? player.techUpgrade : player.basicUpgrade?.type;
}

function clearRewardUpgrade(player: PlayerData, kind: DraftKind): PlayerData {
  const next: PlayerData = { ...player };
  if (kind === 'TECH') {
    delete next.techUpgrade;
  } else {
    delete next.basicUpgrade;
  }
  return next;
}

export function selectRewardUpgrade(
  run: CampaignRun,
  kind: DraftKind,
  playerNumber: number,
  value: string | undefined,
): CampaignRun {
  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return run;

  if (value !== undefined) {
    if (!optionsFor(kind).includes(value)) return run;
    const takenByOther = run.players.some(
      (candidate) =>
        candidate.playerNumber !== playerNumber &&
        rewardUpgradeValue(candidate, kind) === value,
    );
    if (takenByOther) return run;
  }

  const updated =
    value === undefined
      ? clearRewardUpgrade(player, kind)
      : kind === 'TECH'
        ? { ...player, techUpgrade: value as RedSkullTechUpgrade }
        : {
            ...player,
            basicUpgrade: { type: value as RedSkullBasicUpgradeType, tier: 'BASIC' as const },
          };

  return {
    ...run,
    players: run.players.map((candidate) =>
      candidate.playerNumber === playerNumber ? updated : candidate,
    ),
  };
}

export function reevaluateBasicUpgradeTier(run: CampaignRun): CampaignRun {
  if (TERMINAL_STATUSES.includes(run.status as (typeof TERMINAL_STATUSES)[number])) return run;

  const scenario4 = run.scenarios.scenario4;
  const eligible =
    scenario4?.status === 'SUCCESSFUL' &&
    scenario4.hydraPrisonDefeated === true &&
    Array.isArray(scenario4.playersEndedInHeroMode);

  let changed = false;
  const players = run.players.map((player): PlayerData => {
    const upgrade = player.basicUpgrade;
    if (!upgrade) return player;

    const improved =
      eligible && (scenario4.playersEndedInHeroMode as number[]).includes(player.playerNumber);
    const tier = improved ? 'IMPROVED' : 'BASIC';
    if (upgrade.tier === tier) return player;

    changed = true;
    return { ...player, basicUpgrade: { ...upgrade, tier } };
  });

  return changed ? { ...run, players } : run;
}
