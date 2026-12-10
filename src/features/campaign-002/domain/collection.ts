import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { GALACTIC_ARTIFACTS } from '../data/catalogs';
import type { GalacticArtifact } from '../data/catalogs';
import { readGalacticArtifacts } from './run-fields';

/** Victory side-scheme artifacts offered by the artifact dropdown, in catalog order. */
export function eligibleArtifacts(): readonly GalacticArtifact[] {
  return GALACTIC_ARTIFACTS.filter(
    (artifact) => artifact.victory && artifact.type === 'side_scheme',
  );
}

/** Eligible artifacts not yet in the victory display. */
export function availableArtifacts(run: CampaignRun): readonly GalacticArtifact[] {
  const stored = readGalacticArtifacts(run);
  return eligibleArtifacts().filter((artifact) => !stored.includes(artifact.setNumber));
}

/** Trimmed collection entry, or null when it is blank. */
export function readCollectionEntry(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** The Power Gem dropdown is only editable while scenario 4 is current. */
export function isPowerGemEditable(run: CampaignRun): boolean {
  return run.scenarios.scenario4?.status === 'CURRENT';
}

export function powerGemHeroOptions(run: CampaignRun): string[] {
  return run.players.map((player) => player.heroeName);
}
