import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_RUN_FILTERS } from '../domain/run-filters';
import type { RunFilters } from '../domain/run-filters';
import { ASPECT_LABELS, STATUS_LABELS } from '../domain/run-labels';
import { createRunFilterPanel } from './run-filter-panel';
import type { RunFilterPanelOptions } from './run-filter-panel';

let mounted: HTMLElement | null = null;

const FILTER_ROLES = ['player-count-filter', 'status-filter', 'aspect-filter'] as const;

const STATUS_FILTER_ORDER = ['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'LOST'] as const;
const ASPECT_FILTER_ORDER = [
  'LEADERSHIP',
  'JUSTICE',
  'AGGRESSION',
  'PROTECTION',
  'POOL',
] as const;

function mountPanel(options: RunFilterPanelOptions): HTMLElement {
  const panel = createRunFilterPanel(options);
  mounted = panel;
  document.body.append(panel);
  return panel;
}

function query(root: HTMLElement, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function textOf(element: HTMLElement): string {
  return (element.textContent ?? '').trim();
}

function fieldsetByRole(root: HTMLElement, role: string): HTMLFieldSetElement {
  const element = query(root, `fieldset[data-role="${role}"]`);
  if (!(element instanceof HTMLFieldSetElement)) {
    throw new Error(`Expected a <fieldset> with data-role="${role}"`);
  }
  return element;
}

function legendTextOf(fieldset: HTMLFieldSetElement): string {
  const legend = fieldset.querySelector('legend');
  if (legend === null) throw new Error('Expected the fieldset to have a legend');
  return textOf(legend);
}

function checkboxesIn(fieldset: HTMLFieldSetElement): HTMLInputElement[] {
  return Array.from(fieldset.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
}

function checkboxByValue(fieldset: HTMLFieldSetElement, value: string): HTMLInputElement {
  const checkbox = checkboxesIn(fieldset).find((input) => input.value === value);
  if (checkbox === undefined) {
    throw new Error(`Expected a checkbox with value="${value}"`);
  }
  return checkbox;
}

function labelTextFor(fieldset: HTMLFieldSetElement, checkbox: HTMLInputElement): string {
  const wrappingLabel = checkbox.closest('label');
  const label =
    wrappingLabel ??
    (checkbox.id === ''
      ? null
      : fieldset.querySelector<HTMLLabelElement>(`label[for="${checkbox.id}"]`));
  if (label === null) throw new Error('Expected the checkbox to be labelled');
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('input, select').forEach((node) => node.remove());
  return textOf(clone);
}

function checkboxEntries(
  fieldset: HTMLFieldSetElement,
): Array<{ value: string; label: string }> {
  return checkboxesIn(fieldset).map((checkbox) => ({
    value: checkbox.value,
    label: labelTextFor(fieldset, checkbox),
  }));
}

function checkedValues(fieldset: HTMLFieldSetElement): string[] {
  return checkboxesIn(fieldset)
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);
}

function setChecked(checkbox: HTMLInputElement, checked: boolean): void {
  checkbox.checked = checked;
  checkbox.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  document.body.replaceChildren();
});

describe('createRunFilterPanel structure', () => {
  it('renders the panel root with the three labelled fieldsets', () => {
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });

    expect(root.matches('[data-role="run-filter-panel"]')).toBe(true);
    expect(root.querySelectorAll('fieldset')).toHaveLength(3);

    expect(legendTextOf(fieldsetByRole(root, 'player-count-filter'))).toBe('Jugadores');
    expect(legendTextOf(fieldsetByRole(root, 'status-filter'))).toBe('Estado');
    expect(legendTextOf(fieldsetByRole(root, 'aspect-filter'))).toBe('Aspecto');
  });

  it('exposes the expected checkbox options and labels per group', () => {
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });

    const playerCount = fieldsetByRole(root, 'player-count-filter');
    expect(checkboxesIn(playerCount).map((checkbox) => checkbox.value)).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);

    const status = fieldsetByRole(root, 'status-filter');
    expect(checkboxEntries(status)).toEqual(
      STATUS_FILTER_ORDER.map((value) => ({ value, label: STATUS_LABELS[value] })),
    );

    const aspect = fieldsetByRole(root, 'aspect-filter');
    expect(checkboxEntries(aspect)).toEqual(
      ASPECT_FILTER_ORDER.map((value) => ({ value, label: ASPECT_LABELS[value] })),
    );
  });

  it('starts with no checkbox checked when filters are empty', () => {
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });

    for (const role of FILTER_ROLES) {
      const checkboxes = checkboxesIn(fieldsetByRole(root, role));
      expect(checkboxes.length, role).toBeGreaterThan(0);
      for (const checkbox of checkboxes) {
        expect(checkbox.checked, `${role}/${checkbox.value}`).toBe(false);
      }
    }
  });

  it('checks the boxes matching the provided filters', () => {
    const root = mountPanel({
      filters: {
        playerCounts: [1, 3],
        statuses: ['COMPLETED', 'LOST'],
        aspects: ['JUSTICE', 'POOL'],
      },
      onChange: vi.fn(),
    });

    expect(checkedValues(fieldsetByRole(root, 'player-count-filter'))).toEqual(['1', '3']);
    expect(checkedValues(fieldsetByRole(root, 'status-filter'))).toEqual(['COMPLETED', 'LOST']);
    expect(checkedValues(fieldsetByRole(root, 'aspect-filter'))).toEqual(['JUSTICE', 'POOL']);
  });
});

describe('createRunFilterPanel changes', () => {
  it('updates the player count checkbox group as OR values', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange });
    const playerCount = fieldsetByRole(root, 'player-count-filter');
    const two = checkboxByValue(playerCount, '2');
    const four = checkboxByValue(playerCount, '4');

    setChecked(two, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [2], statuses: [], aspects: [] });

    setChecked(four, true);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [2, 4], statuses: [], aspects: [] });

    setChecked(two, false);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [4], statuses: [], aspects: [] });
  });

  it('updates the status checkbox group while preserving the other groups', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({
      filters: { playerCounts: [2], statuses: [], aspects: ['JUSTICE'] },
      onChange,
    });
    const status = fieldsetByRole(root, 'status-filter');

    setChecked(checkboxByValue(status, 'IN_PROGRESS'), true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [2],
      statuses: ['IN_PROGRESS'],
      aspects: ['JUSTICE'],
    });

    setChecked(checkboxByValue(status, 'LOST'), true);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [2],
      statuses: ['IN_PROGRESS', 'LOST'],
      aspects: ['JUSTICE'],
    });
  });

  it('updates the aspect checkbox group while preserving the other groups', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange });
    const aspect = fieldsetByRole(root, 'aspect-filter');

    setChecked(checkboxByValue(aspect, 'JUSTICE'), true);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: [], aspects: ['JUSTICE'] });
  });
});
