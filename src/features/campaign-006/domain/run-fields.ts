import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { PLAYER_SIDE_SCHEMES } from './catalogs';
import type { Marauder, PlayerSideSchemeKey } from './catalogs';

export interface PlayerSideSchemeProgress {
  schemeKey: PlayerSideSchemeKey;
  chosenScenario: number | null;
  isAchieved: boolean;
  isLocked: boolean;
}

export interface Campaign006RunFields {
  defeatedMarauders?: Marauder[];
  marauderScenario2?: Marauder | null;
  savedMorlocks?: number | null;
  hopeSummersDamageScenario3?: number;
  hopeSummersDamageScenario4?: number;
  playerSideSchemes?: PlayerSideSchemeProgress[];
}

export function readDefeatedMarauders(run: Campaign006RunFields): Marauder[] {
  return [...(run.defeatedMarauders ?? [])];
}

export function readMarauderScenario2(run: Campaign006RunFields): Marauder | null {
  return run.marauderScenario2 ?? null;
}

export function readSavedMorlocks(run: Campaign006RunFields): number | null {
  return run.savedMorlocks ?? null;
}

export function readHopeDamage(run: Campaign006RunFields, scenarioNumber: 3 | 4): number {
  return scenarioNumber === 3
    ? (run.hopeSummersDamageScenario3 ?? 0)
    : (run.hopeSummersDamageScenario4 ?? 0);
}

/** Fixed six-row table; missing rows read as unassigned, unachieved and unlocked. */
export function readPlayerSideSchemes(run: Campaign006RunFields): PlayerSideSchemeProgress[] {
  const stored = run.playerSideSchemes ?? [];
  return PLAYER_SIDE_SCHEMES.map((definition) => {
    const row = stored.find((candidate) => candidate.schemeKey === definition.schemeKey);
    return {
      schemeKey: definition.schemeKey,
      chosenScenario: row?.chosenScenario ?? null,
      isAchieved: row?.isAchieved ?? false,
      isLocked: row?.isLocked ?? false,
    };
  });
}

export function readSideScheme(
  run: Campaign006RunFields,
  schemeKey: PlayerSideSchemeKey,
): PlayerSideSchemeProgress {
  const row = readPlayerSideSchemes(run).find((candidate) => candidate.schemeKey === schemeKey);
  if (row === undefined) {
    return { schemeKey, chosenScenario: null, isAchieved: false, isLocked: false };
  }
  return row;
}

/** Scenario 1 hard block: three unique Marauders and saved Morlocks 1-4. */
export function campaign006SuccessBlock(run: CampaignRun, key: string): string | undefined {
  if (key !== 'scenario1') return undefined;

  const marauders = readDefeatedMarauders(run);
  if (marauders.length !== 3 || new Set(marauders).size !== 3) {
    return 'Selecciona tres merodeadores únicos antes de superar el escenario 1.';
  }

  const morlocks = readSavedMorlocks(run);
  if (morlocks === null || morlocks < 1 || morlocks > 4) {
    return 'Indica cuántos morlocks se salvaron (1–4) antes de superar el escenario 1.';
  }

  return undefined;
}
