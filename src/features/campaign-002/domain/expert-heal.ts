import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { readHealedPlayers } from './run-fields';
import type { Campaign002ScenarioFields } from './run-fields';
import { CAMPAIGN_002_SCENARIO_KEYS } from './scenarios';
import { computePlayerUnits } from './units';

export type Campaign002HeroLookup = (
  heroeId: string,
) => { heroePrintedHp: number } | undefined;

export type Campaign002HealFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'RUN_NOT_EDITABLE'
  | 'SCENARIO1_NOT_COMPLETE'
  | 'SCENARIO_NOT_ACTIVE'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_HERO'
  | 'HP_NOT_DAMAGED'
  | 'INSUFFICIENT_UNITS'
  | 'ALREADY_HEALED';

export type Campaign002HealResult =
  | { ok: true; run: CampaignRun; printedHp: number }
  | { ok: false; reason: Campaign002HealFailureReason };

type Campaign002HealEligibility =
  | {
      ok: true;
      player: PlayerData;
      scenarioKey: string;
      printedHp: number;
    }
  | { ok: false; reason: Campaign002HealFailureReason };

function activeScenarioKey(run: CampaignRun): string | undefined {
  return CAMPAIGN_002_SCENARIO_KEYS.find(
    (key) => key !== 'scenario1' && run.scenarios[key]?.status === 'CURRENT',
  );
}

function numericPrintedHp(lookup: Campaign002HeroLookup, heroeId: string): number | undefined {
  const printed = lookup(heroeId)?.heroePrintedHp;
  return typeof printed === 'number' && Number.isFinite(printed) ? printed : undefined;
}

function checkHealEligibility(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign002HeroLookup,
): Campaign002HealEligibility {
  if (run.campaignDifficulty !== 'EXPERT') return { ok: false, reason: 'NORMAL_DIFFICULTY' };
  if (run.status !== 'IN_PROGRESS') return { ok: false, reason: 'RUN_NOT_EDITABLE' };
  if (run.scenarios.scenario1?.status !== 'SUCCESSFUL') {
    return { ok: false, reason: 'SCENARIO1_NOT_COMPLETE' };
  }

  const scenarioKey = activeScenarioKey(run);
  if (scenarioKey === undefined) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };

  const scenario = run.scenarios[scenarioKey] as Campaign002ScenarioFields;
  if (readHealedPlayers(scenario, run.playerCount).includes(playerNumber)) {
    return { ok: false, reason: 'ALREADY_HEALED' };
  }

  const printedHp = numericPrintedHp(lookup, player.heroeId);
  if (printedHp === undefined) return { ok: false, reason: 'UNKNOWN_HERO' };

  if (
    typeof player.currentHp !== 'number' ||
    !Number.isFinite(player.currentHp) ||
    player.currentHp >= printedHp
  ) {
    return { ok: false, reason: 'HP_NOT_DAMAGED' };
  }

  const units = computePlayerUnits(run).find((entry) => entry.playerNumber === playerNumber);
  if (units === undefined || units.availableUnits < 1) {
    return { ok: false, reason: 'INSUFFICIENT_UNITS' };
  }

  return { ok: true, player, scenarioKey, printedHp };
}

export function canHealCampaign002(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign002HeroLookup,
): boolean {
  return checkHealEligibility(run, playerNumber, lookup).ok;
}

export function healCampaign002(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign002HeroLookup,
): Campaign002HealResult {
  const eligibility = checkHealEligibility(run, playerNumber, lookup);
  if (!eligibility.ok) return eligibility;

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  const scenario = next.scenarios[eligibility.scenarioKey] as
    | Campaign002ScenarioFields
    | undefined;
  if (scenario === undefined) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  target.currentHp = eligibility.printedHp;
  scenario.healedPlayers = [
    ...readHealedPlayers(scenario, next.playerCount),
    playerNumber,
  ];
  return { ok: true, run: next, printedHp: eligibility.printedHp };
}
