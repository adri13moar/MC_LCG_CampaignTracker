import type { CampaignStatus, Difficulty, HeroAspect } from './campaign-run';

/**
 * Single source of truth for the player-facing labels of the run domain unions.
 * Every screen must read them from here instead of redeclaring a local copy.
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

export const ASPECT_LABELS: Readonly<Record<HeroAspect, string>> = {
  LEADERSHIP: 'Liderazgo',
  JUSTICE: 'Justicia',
  AGGRESSION: 'Agresión',
  PROTECTION: 'Protección',
  POOL: 'Pool',
};
