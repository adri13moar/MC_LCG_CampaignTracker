import { afterEach, describe, expect, it, vi } from 'vitest';

import { ASPECT_LABELS, STATUS_LABELS } from '../../run-lifecycle/domain/run-labels';
import type { RunFilters } from '../domain/run-filters';
import { createRunFilterPanel } from './run-filter-panel';
import type { RunFilterPanelOptions } from './run-filter-panel';

let mounted: HTMLElement | null = null;

const NO_FILTERS: RunFilters = { playerCount: null, status: null, aspect: null };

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

function selectByRole(root: HTMLElement, role: string): HTMLSelectElement {
  const element = query(root, `select[data-role="${role}"]`);
  if (!(element instanceof HTMLSelectElement)) {
    throw new Error(`Expected a native <select> with data-role="${role}"`);
  }
  return element;
}

function optionEntries(selectElement: HTMLSelectElement): Array<{ value: string; label: string }> {
  return Array.from(selectElement.options, (option) => ({
    value: option.value,
    label: (option.textContent ?? '').trim(),
  }));
}

function labelTextFor(root: HTMLElement, selectElement: HTMLSelectElement): string {
  const wrappingLabel = selectElement.closest('label');
  const label =
    wrappingLabel ??
    (selectElement.id === ''
      ? null
      : root.querySelector<HTMLLabelElement>(`label[for="${selectElement.id}"]`));
  if (label === null) throw new Error('Expected the select to be labelled');
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('select').forEach((node) => node.remove());
  return textOf(clone);
}

function changeValue(selectElement: HTMLSelectElement, value: string): void {
  selectElement.value = value;
  selectElement.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  document.body.replaceChildren();
});

describe('createRunFilterPanel structure', () => {
  it('renders the panel root with the three labelled selects', () => {
    const root = mountPanel({ filters: NO_FILTERS, onChange: vi.fn() });

    expect(root.matches('[data-role="run-filter-panel"]')).toBe(true);

    const playerCount = selectByRole(root, 'player-count-filter');
    const status = selectByRole(root, 'status-filter');
    const aspect = selectByRole(root, 'aspect-filter');

    expect(labelTextFor(root, playerCount)).toBe('Jugadores');
    expect(labelTextFor(root, status)).toBe('Estado');
    expect(labelTextFor(root, aspect)).toBe('Aspecto');
  });

  it('starts with the all option selected and exposes the expected filter options', () => {
    const root = mountPanel({ filters: NO_FILTERS, onChange: vi.fn() });
    const playerCount = selectByRole(root, 'player-count-filter');
    const status = selectByRole(root, 'status-filter');
    const aspect = selectByRole(root, 'aspect-filter');

    expect(playerCount.value).toBe('');
    expect(status.value).toBe('');
    expect(aspect.value).toBe('');

    const playerOptions = optionEntries(playerCount);
    expect(playerOptions[0]?.value).toBe('');
    expect(playerOptions.map(({ value }) => value)).toEqual(['', '1', '2', '3', '4']);

    const statusOptions = optionEntries(status);
    expect(statusOptions[0]?.value).toBe('');
    expect(statusOptions.slice(1)).toEqual(
      STATUS_FILTER_ORDER.map((value) => ({ value, label: STATUS_LABELS[value] })),
    );

    const aspectOptions = optionEntries(aspect);
    expect(aspectOptions[0]?.value).toBe('');
    expect(aspectOptions.slice(1)).toEqual(
      ASPECT_FILTER_ORDER.map((value) => ({ value, label: ASPECT_LABELS[value] })),
    );
  });

  it('reflects the provided filters in the select values', () => {
    const root = mountPanel({
      filters: { playerCount: 2, status: 'COMPLETED', aspect: 'JUSTICE' },
      onChange: vi.fn(),
    });

    expect(selectByRole(root, 'player-count-filter').value).toBe('2');
    expect(selectByRole(root, 'status-filter').value).toBe('COMPLETED');
    expect(selectByRole(root, 'aspect-filter').value).toBe('JUSTICE');
  });
});

describe('createRunFilterPanel changes', () => {
  it('calls onChange with the selected player count and preserves the other filters', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({ filters: NO_FILTERS, onChange });

    changeValue(selectByRole(root, 'player-count-filter'), '2');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ playerCount: 2, status: null, aspect: null });
  });

  it('calls onChange with the selected status and preserves the other filters', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({
      filters: { playerCount: 2, status: 'COMPLETED', aspect: 'JUSTICE' },
      onChange,
    });

    changeValue(selectByRole(root, 'status-filter'), 'LOST');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      playerCount: 2,
      status: 'LOST',
      aspect: 'JUSTICE',
    });
  });

  it('calls onChange with the selected aspect and preserves the other filters', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({
      filters: { playerCount: 3, status: 'ABANDONED', aspect: 'LEADERSHIP' },
      onChange,
    });

    changeValue(selectByRole(root, 'aspect-filter'), 'JUSTICE');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      playerCount: 3,
      status: 'ABANDONED',
      aspect: 'JUSTICE',
    });
  });
});
