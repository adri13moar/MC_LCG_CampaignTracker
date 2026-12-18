import { ASPECTS } from '../domain/aspect-catalog';

export function appendAspectOptions(select: HTMLSelectElement): void {
  for (const aspect of ASPECTS) {
    const option = document.createElement('option');
    option.value = aspect.id;
    option.textContent = aspect.spanishName;
    select.append(option);
  }
}

export function syncPairedAspectOptions(
  first: HTMLSelectElement,
  second: HTMLSelectElement,
): void {
  disableValueInSelect(first, second.value);
  disableValueInSelect(second, first.value);
}

function disableValueInSelect(select: HTMLSelectElement, value: string): void {
  for (const option of Array.from(select.options)) {
    if (option.value === '') {
      option.disabled = false;
    } else {
      option.disabled = option.value === value;
    }
  }
}
