import { ASPECT_LABELS, isHeroAspect } from './aspect-catalog';
import type { CampaignStatus, Difficulty } from './campaign-run';

export { ASPECT_LABELS };

export function getAspectLabel(value: string): string {
  return isHeroAspect(value) ? ASPECT_LABELS[value] : value;
}

/**
 * Single source of truth for the player-facing labels of the run domain unions.
 * Every screen must read them from here or from the aspect catalog instead of
 * redeclaring a local copy.
 */
export const STATUS_LABELS: Readonly<Record<CampaignStatus, string>> = {
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completada',
  ABANDONED: 'Abandonada',
  LOST: 'Derrotada',
};

export const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  NORMAL: 'Normal',
  EXPERT: 'Experto',
};
