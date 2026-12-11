import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_010_SCENARIOS } from './catalogs';
import type { VillainMode } from './catalogs';

/** Initializes the non-linear 010 scenario grid, Kingpin, Mary and removals. */
export function initializeCampaign010Run(
  run: CampaignRun,
  villainMode: VillainMode = 'ORDER',
): CampaignRun {
  if (run.campaignId !== '010') return run;
  const next = structuredClone(run);
  next.villainMode = villainMode;
  for (const definition of CAMPAIGN_010_SCENARIOS) {
    if (next.scenarios[definition.key] === undefined) continue;
    next.scenarios[definition.key] = {
      status: next.scenarios[definition.key].status,
      scenarioId: definition.scenarioId,
      isCompleted: false,
      assignedVillain: null,
      attemptState: 'NONE',
    };
  }
  next.kingpin = { isDefeated: false };
  next.removedCards = [];
  next.trustEstablished = false;
  next.maryDefeated = false;
  return next;
}
