import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { readHeroeRec } from './run-fields';

export type Campaign010HeroLookup = (
  heroeId: string,
) => { heroePrintedHp: number } | undefined;

export type Campaign010HealFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'RUN_NOT_EDITABLE'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_HERO'
  | 'HP_NOT_DAMAGED'
  | 'INVALID_REC';

export type Campaign010HealResult =
  | {
      ok: true;
      run: CampaignRun;
      printedHp: number;
      healed: number;
      rec: number;
    }
  | { ok: false; reason: Campaign010HealFailureReason };

type Campaign010HealEligibility =
  | {
      ok: true;
      player: PlayerData;
      currentHp: number;
      printedHp: number;
    }
  | { ok: false; reason: Campaign010HealFailureReason };

function numericPrintedHp(
  lookup: Campaign010HeroLookup,
  heroeId: string,
): number | undefined {
  const printed = lookup(heroeId)?.heroePrintedHp;
  return typeof printed === 'number' && Number.isFinite(printed) ? printed : undefined;
}

function checkHealEligibility(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign010HeroLookup,
): Campaign010HealEligibility {
  if (run.campaignDifficulty !== 'EXPERT') return { ok: false, reason: 'NORMAL_DIFFICULTY' };
  if (run.status !== 'IN_PROGRESS') return { ok: false, reason: 'RUN_NOT_EDITABLE' };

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

  return { ok: true, player, currentHp: player.currentHp, printedHp };
}

export function canHealCampaign010(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign010HeroLookup,
): boolean {
  return checkHealEligibility(run, playerNumber, lookup).ok;
}

export function healCampaign010(
  run: CampaignRun,
  playerNumber: number,
  lookup: Campaign010HeroLookup,
  recInput?: number,
): Campaign010HealResult {
  const eligibility = checkHealEligibility(run, playerNumber, lookup);
  if (!eligibility.ok) return eligibility;

  const rec = readHeroeRec(eligibility.player) ?? recInput;
  if (typeof rec !== 'number' || !Number.isInteger(rec) || rec <= 0) {
    return { ok: false, reason: 'INVALID_REC' };
  }

  const healed = Math.min(eligibility.printedHp - eligibility.currentHp, rec);

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  target.currentHp = eligibility.currentHp + healed;
  target.heroeRec = rec;

  return {
    ok: true,
    run: next,
    printedHp: eligibility.printedHp,
    healed,
    rec,
  };
}
