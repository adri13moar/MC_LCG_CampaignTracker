/** Additive campaign 002 fields. Missing values keep legacy runs readable. */
export interface PurchasedMarketCard {
  cardId: string;
}

export interface Campaign002PlayerFields {
  purchasedMarketCards?: PurchasedMarketCard[];
}

export interface Campaign002RunFields {
  cardsInCollection?: string[];
  galacticArtifacts?: string[];
  hasPowerGemControl?: string | null;
}

export interface Campaign002ScenarioFields {
  status?: string;
  earnedUnits?: number;
  headhunterDefeated?: boolean;
  evasionCounters?: number | null;
  eliminatedPlayers?: number[];
  healedPlayers?: number[];
}

/** Missing purchases default to no market cards. */
export function readPurchasedMarketCards(player: Campaign002PlayerFields): PurchasedMarketCard[] {
  return (player.purchasedMarketCards ?? []).map((card) => ({ ...card }));
}

/** Missing collection data defaults to no cards. */
export function readCardsInCollection(run: Campaign002RunFields): string[] {
  return [...(run.cardsInCollection ?? [])];
}

/** Missing artifacts default to no artifacts. */
export function readGalacticArtifacts(run: Campaign002RunFields): string[] {
  return [...(run.galacticArtifacts ?? [])];
}

/** Power gem control defaults to nobody and is dropped once that hero leaves the run. */
export function readPowerGemControl(run: {
  hasPowerGemControl?: string | null;
  players: ReadonlyArray<{ heroeName: string }>;
}): string | null {
  const heroeName = run.hasPowerGemControl ?? null;
  if (heroeName === null) return null;
  return run.players.some((player) => player.heroeName === heroeName) ? heroeName : null;
}

/**
 * Returns a run whose Power Gem value is normalized against the current players.
 * The next campaign 002 save persists this value (D-60).
 */
export function normalizeCampaign002Run<T extends Campaign002RunFields & {
  players: ReadonlyArray<{ heroeName: string }>;
}>(run: T): T {
  const hasPowerGemControl = run.hasPowerGemControl ?? null;
  if (readPowerGemControl(run) === hasPowerGemControl) return run;

  const next = structuredClone(run);
  next.hasPowerGemControl = null;
  return next;
}

/** Missing earned units default to zero. */
export function readEarnedUnits(scenario: Campaign002ScenarioFields): number {
  return scenario.earnedUnits ?? 0;
}

/** Missing headhunter state defaults to not defeated. */
export function readHeadhunterDefeated(scenario: Campaign002ScenarioFields): boolean {
  return scenario.headhunterDefeated ?? false;
}

/** Missing evasion counters default to none. */
export function readEvasionCounters(scenario: Campaign002ScenarioFields): number | null {
  return scenario.evasionCounters ?? null;
}

/** Keeps only valid player numbers, without duplicates, in stored order. */
export function readEliminatedPlayers(
  scenario: Campaign002ScenarioFields,
  playerCount: number,
): number[] {
  const eliminated: number[] = [];
  for (const playerNumber of scenario.eliminatedPlayers ?? []) {
    if (!Number.isInteger(playerNumber)) continue;
    if (playerNumber < 1 || playerNumber > playerCount) continue;
    if (eliminated.includes(playerNumber)) continue;
    eliminated.push(playerNumber);
  }
  return eliminated;
}

/** Keeps only valid player numbers, without duplicates, in stored order. */
export function readHealedPlayers(
  scenario: Campaign002ScenarioFields,
  playerCount: number,
): number[] {
  const healed: number[] = [];
  for (const playerNumber of scenario.healedPlayers ?? []) {
    if (!Number.isInteger(playerNumber)) continue;
    if (playerNumber < 1 || playerNumber > playerCount) continue;
    if (healed.includes(playerNumber)) continue;
    healed.push(playerNumber);
  }
  return healed;
}
