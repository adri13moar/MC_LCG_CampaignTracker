import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_005_SCENARIO_KEYS } from './scenarios';

export type Campaign005HeroLookup = (
  heroeId: string,
) => { heroePrintedHp: number } | undefined;

export type Campaign005HealFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'RUN_NOT_EDITABLE'
  | 'SCENARIO1_NOT_COMPLETE'
  | 'SCENARIO_NOT_ACTIVE'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_HERO'
  | 'HP_NOT_DAMAGED'
  | 'ALREADY_HEALED';

export type Campaign005HealResult =
  | { ok: true; run: CampaignRun; printedHp: number }
  | { ok: false; reason: Campaign005HealFailureReason };

type Campaign005HealEligibility =
  | {
      ok: true;
      player: PlayerData;
      scenarioKey: string;
      printedHp: number;
    }
  | { ok: false; reason: Campaign005HealFailureReason };

/** Missing data reads as an empty list; keeps valid unique player numbers in stored order. */
export function readHealedPlayers(
  scenario: { healedPlayers?: number[] } | undefined,
  playerCount: number,
): number[] {
  const healed: number[] = [];
  const stored = scenario?.healedPlayers;
  if (!Array.isArray(stored)) return healed;
  for (const playerNumber of stored) {
    if (!Number.isInteger(playerNumber)) continue;
    if (playerNumber < 1 || playerNumber > playerCount) continue;
    if (healed.includes(playerNumber)) continue;
    healed.push(playerNumber);
  }
  return healed;
}

function activeScenarioKey(run: CampaignRun): string | undefined {
  return CAMPAIGN_005_SCENARIO_KEYS.find(
    (key) => key !== 'scenario1' && run.scenarios[key]?.status === 'CURRENT',
  );
}

function numericPrintedHp(
  lookup: Campaign005HeroLookup,
  heroeId: string,
): number | undefined {
  const printed = lookup(heroeId)?.heroePrintedHp;
  return typeof printed === 'number' && Number.isFinite(printed) ? printed : undefined;
}

function checkHealEligibility(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign005HeroLookup,
): Campaign005HealEligibility {
  if (run.campaignDifficulty !== 'EXPERT') return { ok: false, reason: 'NORMAL_DIFFICULTY' };
  if (run.status !== 'IN_PROGRESS') return { ok: false, reason: 'RUN_NOT_EDITABLE' };
  if (run.scenarios.scenario1?.status !== 'SUCCESSFUL') {
    return { ok: false, reason: 'SCENARIO1_NOT_COMPLETE' };
  }

  const scenarioKey = activeScenarioKey(run);
  if (scenarioKey === undefined) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };

  const scenario = run.scenarios[scenarioKey] as
    | { healedPlayers?: number[] }
    | undefined;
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

  return { ok: true, player, scenarioKey, printedHp };
}

export function canHealCampaign005(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign005HeroLookup,
): boolean {
  return checkHealEligibility(run, playerNumber, lookup).ok;
}

export function healCampaign005(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign005HeroLookup,
): Campaign005HealResult {
  const eligibility = checkHealEligibility(run, playerNumber, lookup);
  if (!eligibility.ok) return eligibility;

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  const scenario = next.scenarios[eligibility.scenarioKey] as
    | { healedPlayers?: number[] }
    | undefined;
  if (scenario === undefined) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  target.currentHp = eligibility.printedHp;
  scenario.healedPlayers = [...readHealedPlayers(scenario, next.playerCount), playerNumber];
  return { ok: true, run: next, printedHp: eligibility.printedHp };
}
