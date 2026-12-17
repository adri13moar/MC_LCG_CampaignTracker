/**
 * Campaign 001 Scenario 4 removed-ally options derived from the run heroes'
 * signature allies. The catalog lookup is injected so tests stay deterministic.
 */
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';

export interface HeroSignatureAllyEntry {
  heroeName: string;
  heroeSpecificAlly: readonly string[];
}

export type HeroSignatureAllyLookup = (
  heroeId: string,
) => HeroSignatureAllyEntry | undefined;

export function signatureAllyRemovalOptions(
  run: CampaignRun,
  lookup: HeroSignatureAllyLookup,
): string[] {
  const options: string[] = [];
  const players = [...run.players].sort(
    (left, right) => left.playerNumber - right.playerNumber,
  );
  for (const player of players) {
    const hero = lookup(player.heroeId);
    const heroName = (hero?.heroeName ?? player.heroeName).trim();
    if (!heroName) continue;
    for (const rawAllyName of hero?.heroeSpecificAlly ?? []) {
      const allyName = rawAllyName.trim();
      if (!allyName) continue;
      const value = `${heroName} - ${allyName}`;
      if (!options.includes(value)) options.push(value);
    }
  }
  return options;
}
