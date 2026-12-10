import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { GALACTIC_ARTIFACTS, VICTORY_ARTIFACT_SET_NUMBERS } from '../data/catalogs';
import type { GalacticArtifact } from '../data/catalogs';
import { readGalacticArtifacts } from './run-fields';
import type { Campaign002MutationResult } from './mutations';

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

/** Adds an eligible artifact to the global victory display. */
export function addArtifact(run: CampaignRun, setNumber: string): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!VICTORY_ARTIFACT_SET_NUMBERS.includes(setNumber)) {
    return { ok: false, error: 'ARTIFACT_NOT_ELIGIBLE' };
  }
  if (readGalacticArtifacts(run).includes(setNumber)) {
    return { ok: false, error: 'ARTIFACT_ALREADY_PRESENT' };
  }

  const next = structuredClone(run);
  next.galacticArtifacts = [...readGalacticArtifacts(run), setNumber];
  return { ok: true, run: next };
}

/** Removes an artifact from the victory display. */
export function removeArtifact(run: CampaignRun, setNumber: string): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!readGalacticArtifacts(run).includes(setNumber)) {
    return { ok: false, error: 'ARTIFACT_NOT_PRESENT' };
  }

  const next = structuredClone(run);
  next.galacticArtifacts = readGalacticArtifacts(run).filter((stored) => stored !== setNumber);
  return { ok: true, run: next };
}

/** Adds a trimmed collection card and rejects blank entries. */
export function addCollectionCard(run: CampaignRun, value: string): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const trimmed = readCollectionEntry(value);
  if (trimmed === null) return { ok: false, error: 'INVALID_COLLECTION_ENTRY' };

  const next = structuredClone(run);
  next.cardsInCollection = [...(run.cardsInCollection ?? []), trimmed];
  return { ok: true, run: next };
}

/** Removes the collection card at the given row index. */
export function removeCollectionCard(
  run: CampaignRun,
  index: number,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const cards = run.cardsInCollection ?? [];
  if (!Number.isInteger(index) || index < 0 || index >= cards.length) {
    return { ok: false, error: 'INVALID_COLLECTION_ENTRY' };
  }

  const next = structuredClone(run);
  next.cardsInCollection = cards.filter((_, cardIndex) => cardIndex !== index);
  return { ok: true, run: next };
}

/** Assigns or clears the Power Gem controller while scenario 4 is current. */
export function setPowerGemControl(
  run: CampaignRun,
  heroeName: string | null,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!isPowerGemEditable(run)) return { ok: false, error: 'POWER_GEM_NOT_EDITABLE' };
  if (heroeName !== null && !powerGemHeroOptions(run).includes(heroeName)) {
    return { ok: false, error: 'UNKNOWN_HERO' };
  }

  const next = structuredClone(run);
  next.hasPowerGemControl = heroeName;
  return { ok: true, run: next };
}
