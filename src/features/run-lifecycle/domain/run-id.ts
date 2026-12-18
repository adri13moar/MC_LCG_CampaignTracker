import { ASPECT_IDS, isHeroAspect, type HeroAspect } from './aspect-catalog';
import { MULTIASPECT_TAG } from './hero-aspect-policy';

export const MAX_RUN_ID_SEQUENCE = 999;

export type RunIdAspect = HeroAspect | typeof MULTIASPECT_TAG.id;

export interface RunIdParts {
  campaignId: string;
  heroeId: string;
  aspect: RunIdAspect;
  sequence: number;
}

const RUN_ID_ASPECTS: readonly RunIdAspect[] = [...ASPECT_IDS, MULTIASPECT_TAG.id];

function isRunIdAspect(value: unknown): value is RunIdAspect {
  return value === MULTIASPECT_TAG.id || isHeroAspect(value);
}

const CAMPAIGN_ID_PATTERN = /^[0-9]{3}$/;
const HEROE_ID_PATTERN = /^[A-Z0-9]{4}$/;
const RUN_ID_PATTERN = new RegExp(
  `^(?<campaignId>[0-9]{3})-(?<heroeId>[A-Z0-9]{4})-(?<aspect>${RUN_ID_ASPECTS.join('|')})-(?<sequence>[0-9]{3})$`,
);

export function formatRunId(parts: RunIdParts): string {
  const { campaignId, heroeId, aspect, sequence } = parts;

  if (!CAMPAIGN_ID_PATTERN.test(campaignId)) {
    throw new RangeError('campaignId must be exactly three digits.');
  }

  if (!HEROE_ID_PATTERN.test(heroeId)) {
    throw new RangeError('heroeId must be exactly four uppercase alphanumeric characters.');
  }

  if (!isRunIdAspect(aspect)) {
    throw new RangeError('aspect must be a known hero aspect.');
  }

  if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_RUN_ID_SEQUENCE) {
    throw new RangeError(`sequence must be an integer between 1 and ${MAX_RUN_ID_SEQUENCE}.`);
  }

  return `${campaignId}-${heroeId}-${aspect}-${String(sequence).padStart(3, '0')}`;
}

export function parseRunId(runId: string): RunIdParts | null {
  const groups = RUN_ID_PATTERN.exec(runId)?.groups;
  if (groups === undefined) {
    return null;
  }

  const campaignId: unknown = groups.campaignId;
  const heroeId: unknown = groups.heroeId;
  const aspect: unknown = groups.aspect;
  const sequenceSuffix: unknown = groups.sequence;

  if (
    typeof campaignId !== 'string' ||
    typeof heroeId !== 'string' ||
    typeof sequenceSuffix !== 'string' ||
    !isRunIdAspect(aspect)
  ) {
    return null;
  }

  const sequence = Number(sequenceSuffix);
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_RUN_ID_SEQUENCE) {
    return null;
  }

  return { campaignId, heroeId, aspect, sequence };
}
