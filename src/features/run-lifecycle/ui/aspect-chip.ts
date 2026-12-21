import type { HeroAspect } from '../domain/campaign-run';
import { MULTIASPECT_TAG } from '../domain/hero-aspect-policy';
import { getAspectLabel } from '../domain/run-labels';

function aspectColorVariable(aspect: HeroAspect): string {
  return `var(--aspect-${String(aspect).toLowerCase()})`;
}

export function applyAspectChipColors(
  element: HTMLElement,
  aspects: readonly HeroAspect[],
): void {
  const [first, second] = aspects;

  if (first === undefined) {
    element.dataset.value = MULTIASPECT_TAG.id;
    return;
  }

  if (second === undefined) {
    element.dataset.value = first;
    return;
  }

  element.dataset.split = `${first},${second}`;
  element.style.setProperty('--aspect-chip-primary', aspectColorVariable(first));
  element.style.setProperty('--aspect-chip-secondary', aspectColorVariable(second));
}

export function createAspectChip(aspects: readonly HeroAspect[]): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.dataset.role = 'aspect-chip';
  applyAspectChipColors(chip, aspects);

  const [first, second] = aspects;

  if (first === undefined) {
    chip.textContent = MULTIASPECT_TAG.spanishName;
    return chip;
  }

  if (second === undefined) {
    chip.textContent = getAspectLabel(first);
    return chip;
  }

  chip.textContent = `${getAspectLabel(first)} + ${getAspectLabel(second)}`;
  return chip;
}
