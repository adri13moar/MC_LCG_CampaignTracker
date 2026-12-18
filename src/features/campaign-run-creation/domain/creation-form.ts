import type { HeroCatalogEntry } from '../../campaign-run-detail/data/hero-catalog';
import type {
  CreateRunInput,
  Difficulty,
  HeroAspect,
} from '../../run-lifecycle/domain/campaign-run';
import { getHeroAspectPolicy, orderAspects } from '../../run-lifecycle/domain/hero-aspect-policy';
import { getCampaignCreationFields } from '../../campaign-registry/domain/campaign-creation';

export interface PlayerDraft {
  playerName: string;
  heroeId: string;
  aspect: HeroAspect | null;
  secondaryAspect: HeroAspect | null;
}

export interface CreationDraft {
  campaignId: string;
  startDate: string;
  campaignOptions: Readonly<Record<string, string>>;
  playerCount: number;
  campaignDifficulty: Difficulty;
  scenarioDifficulty: Difficulty;
  players: PlayerDraft[];
}

export type CreationFieldError =
  | 'REQUIRED_PLAYER_NAME'
  | 'REQUIRED_HERO'
  | 'UNKNOWN_HERO'
  | 'DUPLICATE_HERO'
  | 'REQUIRED_ASPECT'
  | 'DUPLICATE_ASPECT'
  | 'FUTURE_DATE'
  | 'INVALID_DATE';

export interface PlayerFieldErrors {
  playerName?: CreationFieldError;
  heroeId?: CreationFieldError;
  aspect?: CreationFieldError;
  secondaryAspect?: CreationFieldError;
}

export interface CreationErrors {
  startDate?: CreationFieldError;
  players: PlayerFieldErrors[];
}

export type CreationFieldKey =
  | 'startDate'
  | `player${number}.playerName`
  | `player${number}.heroeId`
  | `player${number}.aspect`
  | `player${number}.secondaryAspect`;

export interface CreationValidation {
  ok: boolean;
  errors: CreationErrors;
  firstInvalidField?: CreationFieldKey;
}

export const MIN_PLAYER_COUNT = 1;
export const MAX_PLAYER_COUNT = 4;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INCOMPLETE_DRAFT_MESSAGE = 'The creation draft is incomplete.';

function emptyPlayerDraft(): PlayerDraft {
  return { playerName: '', heroeId: '', aspect: null, secondaryAspect: null };
}

function clampPlayerCount(playerCount: number): number {
  if (!Number.isInteger(playerCount)) return MIN_PLAYER_COUNT;
  return Math.min(MAX_PLAYER_COUNT, Math.max(MIN_PLAYER_COUNT, playerCount));
}

export function createInitialDraft(campaignId: string, today: string): CreationDraft {
  const campaignOptions: Record<string, string> = {};
  for (const field of getCampaignCreationFields(campaignId) ?? []) {
    campaignOptions[field.key] = field.defaultValue;
  }

  return {
    campaignId,
    startDate: today,
    campaignOptions,
    playerCount: MIN_PLAYER_COUNT,
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players: [emptyPlayerDraft()],
  };
}

export function resizeDraftPlayers(draft: CreationDraft, playerCount: number): CreationDraft {
  const nextCount = clampPlayerCount(playerCount);
  const players = Array.from({ length: nextCount }, (_unused, index) => {
    const existing = draft.players[index];
    return existing === undefined ? emptyPlayerDraft() : { ...existing };
  });

  return { ...draft, playerCount: nextCount, players };
}

export function heroOptionsFor(
  draft: CreationDraft,
  playerIndex: number,
  catalog: readonly HeroCatalogEntry[],
): HeroCatalogEntry[] {
  const takenByOthers = new Set(
    draft.players
      .filter((_player, index) => index !== playerIndex)
      .map((player) => player.heroeId)
      .filter((heroeId) => heroeId !== ''),
  );

  return catalog.filter((entry) => !takenByOthers.has(entry.heroeId));
}

function isValidCalendarDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function findDuplicateHeroeIds(players: readonly PlayerDraft[]): {
  duplicates: Set<string>;
  firstRepeatedIndex: number | undefined;
} {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  let firstRepeatedIndex: number | undefined;

  players.forEach((player, index) => {
    if (player.heroeId === '') return;
    if (seen.has(player.heroeId)) {
      duplicates.add(player.heroeId);
      if (firstRepeatedIndex === undefined) firstRepeatedIndex = index;
      return;
    }
    seen.add(player.heroeId);
  });

  return { duplicates, firstRepeatedIndex };
}

export function validateCreationDraft(
  draft: CreationDraft,
  options: { today: string; catalog: readonly HeroCatalogEntry[] },
): CreationValidation {
  const errors: CreationErrors = {
    players: draft.players.map(() => ({})),
  };

  if (draft.startDate === '' || !isValidCalendarDate(draft.startDate)) {
    errors.startDate = 'INVALID_DATE';
  } else if (draft.startDate > options.today) {
    errors.startDate = 'FUTURE_DATE';
  }

  const knownHeroeIds = new Set(options.catalog.map((entry) => entry.heroeId));
  const { duplicates, firstRepeatedIndex } = findDuplicateHeroeIds(draft.players);

  draft.players.forEach((player, index) => {
    const playerErrors = errors.players[index];
    if (playerErrors === undefined) return;

    if (player.playerName.trim() === '') {
      playerErrors.playerName = 'REQUIRED_PLAYER_NAME';
    }

    if (player.heroeId === '') {
      playerErrors.heroeId = 'REQUIRED_HERO';
    } else if (!knownHeroeIds.has(player.heroeId)) {
      playerErrors.heroeId = 'UNKNOWN_HERO';
    } else if (duplicates.has(player.heroeId)) {
      playerErrors.heroeId = 'DUPLICATE_HERO';
    }

    const policy = getHeroAspectPolicy(player.heroeId);
    if (policy === 'SINGLE') {
      if (player.aspect === null) {
        playerErrors.aspect = 'REQUIRED_ASPECT';
      }
    } else if (policy === 'DUAL_DISTINCT') {
      if (player.aspect === null) {
        playerErrors.aspect = 'REQUIRED_ASPECT';
      }
      if (player.secondaryAspect === null) {
        playerErrors.secondaryAspect = 'REQUIRED_ASPECT';
      } else if (player.aspect === player.secondaryAspect) {
        playerErrors.secondaryAspect = 'DUPLICATE_ASPECT';
      }
    }
  });

  const firstInvalidField = findFirstInvalidField(errors, firstRepeatedIndex);

  return {
    ok: firstInvalidField === undefined,
    errors,
    firstInvalidField,
  };
}

function findFirstInvalidField(
  errors: CreationErrors,
  firstRepeatedIndex: number | undefined,
): CreationFieldKey | undefined {
  if (errors.startDate !== undefined) return 'startDate';

  for (let index = 0; index < errors.players.length; index += 1) {
    const playerErrors = errors.players[index];
    if (playerErrors === undefined) continue;

    const playerNumber = index + 1;
    if (playerErrors.playerName !== undefined) return `player${playerNumber}.playerName`;
    if (playerErrors.heroeId !== undefined) {
      const isDuplicateForEarlierPlayer =
        playerErrors.heroeId === 'DUPLICATE_HERO' && index !== firstRepeatedIndex;
      if (!isDuplicateForEarlierPlayer) return `player${playerNumber}.heroeId`;
    }
    if (playerErrors.aspect !== undefined) return `player${playerNumber}.aspect`;
    if (playerErrors.secondaryAspect !== undefined) {
      return `player${playerNumber}.secondaryAspect`;
    }
  }

  return undefined;
}

export function toCreateRunInput(
  draft: CreationDraft,
  catalog: readonly HeroCatalogEntry[],
  scenarioKeys: readonly string[],
): CreateRunInput {
  const players = draft.players.map((player) => {
    const hero = catalog.find((entry) => entry.heroeId === player.heroeId);
    if (hero === undefined) {
      throw new Error(INCOMPLETE_DRAFT_MESSAGE);
    }

    let aspects: HeroAspect[];
    const policy = getHeroAspectPolicy(player.heroeId);
    if (policy === 'SINGLE') {
      if (player.aspect === null) throw new Error(INCOMPLETE_DRAFT_MESSAGE);
      aspects = [player.aspect];
    } else if (policy === 'MULTIASPECT') {
      aspects = [];
    } else {
      if (
        player.aspect === null ||
        player.secondaryAspect === null ||
        player.aspect === player.secondaryAspect
      ) {
        throw new Error(INCOMPLETE_DRAFT_MESSAGE);
      }
      aspects = orderAspects([player.aspect, player.secondaryAspect]);
    }

    return {
      playerName: player.playerName.trim(),
      heroeId: hero.heroeId,
      heroeName: hero.heroeName,
      aspects,
      currentHp: draft.campaignDifficulty === 'EXPERT' ? hero.heroePrintedHp : null,
    };
  });

  const input: CreateRunInput = {
    campaignId: draft.campaignId,
    startDate: draft.startDate,
    playerCount: draft.playerCount,
    campaignDifficulty: draft.campaignDifficulty,
    scenarioDifficulty: draft.scenarioDifficulty,
    scenarioKeys: [...scenarioKeys],
    players,
  };
  const campaignOptions: Record<string, string> = {};
  for (const field of getCampaignCreationFields(draft.campaignId) ?? []) {
    const value = draft.campaignOptions[field.key];
    if (value !== undefined) campaignOptions[field.key] = value;
  }
  if (Object.keys(campaignOptions).length > 0) input.campaignOptions = campaignOptions;
  return input;
}
