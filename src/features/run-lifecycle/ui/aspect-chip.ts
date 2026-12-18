import type { HeroAspect } from '../domain/campaign-run';
import { MULTIASPECT_TAG } from '../domain/hero-aspect-policy';
import { getAspectLabel } from '../domain/run-labels';

function aspectColorVariable(aspect: HeroAspect): string {
  return `var(--aspect-${String(aspect).toLowerCase()})`;
}

export function createAspectChip(aspects: readonly HeroAspect[]): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.dataset.role = 'aspect-chip';

  const [first, second] = aspects;

  if (first === undefined) {
    chip.dataset.value = MULTIASPECT_TAG.id;
    chip.textContent = MULTIASPECT_TAG.spanishName;
    return chip;
  }

  if (second === undefined) {
    chip.dataset.value = first;
    chip.textContent = getAspectLabel(first);
    return chip;
  }

  chip.dataset.split = `${first},${second}`;
  chip.textContent = `${getAspectLabel(first)} + ${getAspectLabel(second)}`;
  chip.style.setProperty('--aspect-chip-primary', aspectColorVariable(first));
  chip.style.setProperty('--aspect-chip-secondary', aspectColorVariable(second));
  return chip;
}
