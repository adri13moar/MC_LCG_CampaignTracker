import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { PROFESSOR_MISSION_KEY } from '../data/catalogs';
import { assignMissionForScenario } from './missions';
import { readOverseers, readSideMissions } from './run-fields';

/** Initializes campaign 007 defaults: scenario 1 mission, professor on 5 and Overseers. */
export function initializeCampaign007Run(
  run: CampaignRun,
  random: () => number = Math.random,
): CampaignRun {
  if (run.campaignId !== '007') return run;

  const next = structuredClone(run);
  next.sideMissions = readSideMissions(next);
  next.overseers = readOverseers(next);
  next.campaignResult = null;

  const assigned = assignMissionForScenario(next, 1, random);
  const initialized = assigned.ok ? assigned.run : next;

  const professor = initialized.sideMissions?.find(
    (mission) => mission.missionKey === PROFESSOR_MISSION_KEY,
  );
  if (professor !== undefined) professor.assignedScenario = 5;

  return initialized;
}
