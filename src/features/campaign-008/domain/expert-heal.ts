import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_008_SCENARIO_KEYS } from './catalogs';
import { readHeroeRec, readRemainingSecrets } from './run-fields';
import { SECRET_DIRECTORS, secretMaximum } from './secrets';
import type { SecretDirector } from './secrets';

export type Campaign008HeroLookup = (
  heroeId: string,
) => { heroePrintedHp: number } | undefined;

export type Campaign008HealFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'RUN_NOT_EDITABLE'
  | 'SCENARIO1_NOT_COMPLETE'
  | 'SCENARIO_NOT_ACTIVE'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_HERO'
  | 'HP_NOT_DAMAGED'
  | 'INVALID_REC'
  | 'INVALID_BOARD_MEMBER';

export interface Campaign008HealInput {
  rec?: number;
  boardMember?: string;
}

export type Campaign008HealResult =
  | {
      ok: true;
      run: CampaignRun;
      printedHp: number;
      healed: number;
      rec: number;
      boardMember: SecretDirector;
    }
  | { ok: false; reason: Campaign008HealFailureReason };

type Campaign008HealEligibility =
  | {
      ok: true;
      player: PlayerData;
      scenarioKey: string;
      printedHp: number;
    }
  | { ok: false; reason: Campaign008HealFailureReason };

function activeScenarioKey(run: CampaignRun): string | undefined {
  return CAMPAIGN_008_SCENARIO_KEYS.find(
    (key) => key !== 'scenario1' && run.scenarios[key]?.status === 'CURRENT',
  );
}

function numericPrintedHp(
  lookup: Campaign008HeroLookup,
  heroeId: string,
): number | undefined {
  const printed = lookup(heroeId)?.heroePrintedHp;
  return typeof printed === 'number' && Number.isFinite(printed) ? printed : undefined;
}

function checkHealEligibility(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign008HeroLookup,
): Campaign008HealEligibility {
  if (run.campaignDifficulty !== 'EXPERT') return { ok: false, reason: 'NORMAL_DIFFICULTY' };
  if (run.status !== 'IN_PROGRESS') return { ok: false, reason: 'RUN_NOT_EDITABLE' };
  if (run.scenarios.scenario1?.status !== 'SUCCESSFUL') {
    return { ok: false, reason: 'SCENARIO1_NOT_COMPLETE' };
  }

  const scenarioKey = activeScenarioKey(run);
  if (scenarioKey === undefined) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };

  const printedHp = numericPrintedHp(lookup, player.heroeId);
  if (printedHp === undefined) return { ok: false, reason: 'UNKNOWN_HERO' };

  if (
    typeof player.currentHp !== 'number' ||
    !Number.isFinite(player.currentHp) ||
    player.currentHp >= printedHp
  ) {
    return { ok: false, reason: 'HP_NOT_DAMAGED' };
  }

  return { ok: true, player, scenarioKey, printedHp };
}

export function canHealCampaign008(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign008HeroLookup,
): boolean {
  return checkHealEligibility(run, playerNumber, lookup).ok;
}

export function healCampaign008(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign008HeroLookup,
  input: Campaign008HealInput,
): Campaign008HealResult {
  const eligibility = checkHealEligibility(run, playerNumber, lookup);
  if (!eligibility.ok) return eligibility;

  const rec = readHeroeRec(eligibility.player) ?? input.rec;
  if (typeof rec !== 'number' || !Number.isInteger(rec) || rec <= 0) {
    return { ok: false, reason: 'INVALID_REC' };
  }
  const selected = input.boardMember;
  if (
    typeof selected !== 'string' ||
    !(SECRET_DIRECTORS as readonly string[]).includes(selected)
  ) {
    return { ok: false, reason: 'INVALID_BOARD_MEMBER' };
  }
  const boardMember = selected as SecretDirector;

  const currentHp = eligibility.player.currentHp ?? 0;
  const healed = Math.min(eligibility.printedHp - currentHp, rec);

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  target.currentHp = currentHp + healed;
  target.heroeRec = rec;

  const scenarioNumber = Number(eligibility.scenarioKey.replace('scenario', ''));
  if (scenarioNumber >= 2 && scenarioNumber <= 4) {
    const row = readRemainingSecrets(next, scenarioNumber);
    const nextValue = Math.min(secretMaximum(next), row[boardMember] + 1);
    next.remainingSecrets = {
      ...(next.remainingSecrets ?? {}),
      [scenarioNumber]: { ...row, [boardMember]: nextValue },
    };
  }

  return {
    ok: true,
    run: next,
    printedHp: eligibility.printedHp,
    healed,
    rec,
    boardMember,
  };
}
