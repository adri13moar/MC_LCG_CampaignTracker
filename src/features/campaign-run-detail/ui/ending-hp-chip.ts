import type { CampaignRun, HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import { applyAspectChipColors } from '../../run-lifecycle/ui/aspect-chip';

export interface EndingHpChipInput {
  playerNumber: number;
  heroeName: string;
  hp: number;
  aspects: readonly HeroAspect[];
}

export function createEndingHpChip(input: EndingHpChipInput): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.dataset.role = 'ending-hp-chip';
  chip.dataset.player = String(input.playerNumber);
  chip.textContent = `${input.heroeName}: ${input.hp}`;
  applyAspectChipColors(chip, input.aspects);
  return chip;
}

export function createEndingHpChips(
  run: CampaignRun,
  endingHp: Readonly<Record<number, number>>,
  endingAspects?: Readonly<Record<number, readonly HeroAspect[]>>,
): HTMLSpanElement {
  const container = document.createElement('span');
  container.dataset.role = 'ending-hp';
  container.dataset.field = 'ending-hp';
  container.setAttribute('aria-label', 'HP al final');
  container.setAttribute('role', 'group');

  const playerNumbers = Object.keys(endingHp)
    .map((key) => Number(key))
    .sort((a, b) => a - b);

  for (const playerNumber of playerNumbers) {
    const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
    const heroeName = player?.heroeName ?? `J${playerNumber}`;
    const hp = endingHp[playerNumber];
    if (hp === undefined) {
      continue;
    }

    let aspects: readonly HeroAspect[];
    if (
      endingAspects !== undefined &&
      Object.prototype.hasOwnProperty.call(endingAspects, playerNumber)
    ) {
      aspects = endingAspects[playerNumber] ?? [];
    } else {
      aspects = player?.aspects ?? [];
    }

    container.append(
      createEndingHpChip({
        playerNumber,
        heroeName,
        hp,
        aspects,
      }),
    );
  }

  return container;
}
