import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_RUN_FILTERS } from '../domain/run-filters';
import type { RunFilters } from '../domain/run-filters';
import { ASPECT_LABELS, STATUS_LABELS } from '../domain/run-labels';
import { createRunFilterDisclosure, createRunFilterPanel } from './run-filter-panel';

let mounted: HTMLElement | null = null;

const FILTER_ROLES = ['player-count-filter', 'status-filter', 'aspect-filter'] as const;
const CAMPAIGN_FILTER_ROLE = 'campaign-filter' as const;
const ALL_FILTER_ROLES = [CAMPAIGN_FILTER_ROLE, ...FILTER_ROLES] as const;

type FilterGroupRole = (typeof FILTER_ROLES)[number];
type AnyFilterGroupRole = (typeof ALL_FILTER_ROLES)[number];

interface CampaignGroupOption {
  readonly value: string;
  readonly label: string;
}

interface CampaignGroupOptions {
  readonly options: readonly CampaignGroupOption[];
  readonly selectedValues: readonly string[];
}

type RunFilterChangeHandler = (filters: RunFilters, campaigns?: readonly string[]) => void;

type GroupExpandedChangeHandler = {
  bivarianceHack(role: AnyFilterGroupRole, expanded: boolean): void;
}['bivarianceHack'];

interface RunFilterPanelOptions {
  readonly filters: RunFilters;
  readonly onChange: RunFilterChangeHandler;
  readonly expandedGroups?: readonly AnyFilterGroupRole[];
  readonly onGroupExpandedChange?: GroupExpandedChangeHandler;
  readonly campaignGroup?: CampaignGroupOptions;
}

interface RunFilterDisclosureOptions extends RunFilterPanelOptions {
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
}

const CAMPAIGN_OPTIONS: readonly CampaignGroupOption[] = [
  { value: '001', label: 'La Tiranía de Cráneo Rojo' },
  { value: '002', label: 'La Sombra del Titán Loco' },
  { value: 'unknown', label: 'Campaña no disponible' },
];

const STATUS_FILTER_ORDER = ['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'LOST'] as const;
const ASPECT_FILTER_ORDER = [
  'LEADERSHIP',
  'JUSTICE',
  'PROTECTION',
  'AGGRESSION',
  'POOL',
] as const;

function mountPanel(options: RunFilterPanelOptions): HTMLElement {
  const panel = createRunFilterPanel(options);
  mounted = panel;
  document.body.append(panel);
  return panel;
}

function mountDisclosure(
  options: RunFilterDisclosureOptions,
): { toggle: HTMLButtonElement; panel: HTMLElement } {
  const disclosure = createRunFilterDisclosure(options);
  mounted = document.createElement('div');
  mounted.append(disclosure.toggle, disclosure.panel);
  document.body.append(mounted);
  return disclosure;
}

function query(root: HTMLElement, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function directChildrenOf(element: Element): Element[] {
  return Array.from(element.children);
}

function filterOptionsChildOf(fieldset: HTMLFieldSetElement): HTMLElement | null {
  const options = directChildrenOf(fieldset).find((child) =>
    child.matches('[data-role="filter-options"]'),
  );
  return options instanceof HTMLElement ? options : null;
}

function filterOptionsOf(fieldset: HTMLFieldSetElement): HTMLElement {
  const options = filterOptionsChildOf(fieldset);
  if (options === null) {
    throw new Error('Expected the fieldset to contain a [data-role="filter-options"] child');
  }
  return options;
}

function directLegendOf(fieldset: HTMLFieldSetElement): HTMLLegendElement {
  const legends = directChildrenOf(fieldset).filter(
    (child): child is HTMLLegendElement => child instanceof HTMLLegendElement,
  );
  if (legends.length !== 1) {
    throw new Error('Expected the fieldset to have exactly one direct legend');
  }
  return legends[0];
}

function groupTriggerOf(fieldset: HTMLFieldSetElement): HTMLButtonElement {
  const triggers = directLegendOf(fieldset).querySelectorAll<HTMLElement>(
    '[data-role="filter-group-toggle"]',
  );
  if (triggers.length !== 1) {
    throw new Error(
      `Expected the legend to contain exactly one filter-group-toggle trigger, found ${triggers.length}`,
    );
  }
  const trigger = triggers[0];
  if (!(trigger instanceof HTMLButtonElement)) {
    throw new Error('Expected the filter-group-toggle trigger to be a <button>');
  }
  return trigger;
}

function countBadgeOf(toggle: HTMLElement): HTMLElement {
  const badge = query(toggle, '[data-role="filter-count"]');
  if (badge === null) throw new Error('Expected the toggle to contain a filter-count badge');
  return badge;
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

describe('createRunFilterDisclosure structure', () => {
  it('renders a collapsed native toggle button wired to the filter panel', () => {
    const { toggle, panel } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
    });

    expect(toggle).toBeInstanceOf(HTMLButtonElement);
    expect(toggle.type).toBe('button');
    expect(toggle.dataset.role).toBe('filter-toggle');
    expect(toggle.dataset.action).toBe('toggle-filters');
    expect(textOf(toggle)).toBe('Filtros');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.hasAttribute('aria-label')).toBe(false);

    const controls = toggle.getAttribute('aria-controls');
    expect(controls).not.toBeNull();
    expect(controls).not.toBe('');
    expect(panel.matches('[data-role="run-filter-panel"]')).toBe(true);
    expect(panel.id).not.toBe('');
    expect(panel.id).toBe(controls);
    expect(panel.dataset.expanded).toBe('false');

    expect(panel.querySelectorAll('fieldset')).toHaveLength(3);
    expect(legendTextOf(fieldsetByRole(panel, 'player-count-filter'))).toBe('Jugadores');
    expect(legendTextOf(fieldsetByRole(panel, 'status-filter'))).toBe('Estado');
    expect(legendTextOf(fieldsetByRole(panel, 'aspect-filter'))).toBe('Aspecto');
    for (const role of FILTER_ROLES) {
      expect(checkboxesIn(fieldsetByRole(panel, role)).length, role).toBeGreaterThan(0);
    }
  });

  it('starts expanded when the expanded option is true', () => {
    const { toggle, panel } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
      expanded: true,
    });

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');
  });

  it('gives two disclosures distinct panel ids and matching aria-controls', () => {
    const first = mountDisclosure({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });
    const second = mountDisclosure({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });

    const firstId = first.panel.id;
    const secondId = second.panel.id;

    expect(firstId).not.toBe('');
    expect(secondId).not.toBe('');
    expect(firstId).not.toBe(secondId);
    expect(first.toggle.getAttribute('aria-controls')).toBe(firstId);
    expect(second.toggle.getAttribute('aria-controls')).toBe(secondId);
  });
});

describe('createRunFilterDisclosure toggle interaction', () => {
  it('flips the disclosure state without changing filters or moving focus', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const onExpandedChange = vi.fn<(expanded: boolean) => void>();
    const { toggle, panel } = mountDisclosure({
      filters: { playerCounts: [2], statuses: ['COMPLETED'], aspects: [] },
      onChange,
      onExpandedChange,
    });
    const playerCount = fieldsetByRole(panel, 'player-count-filter');
    const status = fieldsetByRole(panel, 'status-filter');
    const checkbox = checkboxByValue(playerCount, '2');

    toggle.focus();
    expect(document.activeElement).toBe(toggle);

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(checkbox.checked).toBe(true);
    expect(checkedValues(playerCount)).toEqual(['2']);
    expect(checkedValues(status)).toEqual(['COMPLETED']);
    expect(document.activeElement).toBe(toggle);

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panel.dataset.expanded).toBe('false');
    expect(onExpandedChange).toHaveBeenCalledTimes(2);
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(checkbox.checked).toBe(true);
    expect(checkedValues(playerCount)).toEqual(['2']);
    expect(checkedValues(status)).toEqual(['COMPLETED']);
    expect(document.activeElement).toBe(toggle);
  });
});

describe('createRunFilterDisclosure count badge', () => {
  it('omits the badge and aria-label when filters are empty', () => {
    const { toggle } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
    });

    expect(query(toggle, '[data-role="filter-count"]')).toBeNull();
    expect(toggle.hasAttribute('aria-label')).toBe(false);
    expect(textOf(toggle)).toBe('Filtros');
  });

  it('shows the active count from creation filters in the badge and accessible name', () => {
    const { toggle } = mountDisclosure({
      filters: {
        playerCounts: [1, 2],
        statuses: ['COMPLETED'],
        aspects: ['JUSTICE', 'POOL'],
      },
      onChange: vi.fn(),
    });

    const badge = countBadgeOf(toggle);
    expect(toggle.contains(badge)).toBe(true);
    expect(textOf(badge)).toBe('5');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (5 activos)');
  });

  it('uses the singular accessible name when exactly one checkbox is active', () => {
    const { toggle } = mountDisclosure({
      filters: { playerCounts: [2], statuses: [], aspects: [] },
      onChange: vi.fn(),
    });

    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
  });

  it('updates the badge and accessible name on checkbox changes without remounting', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const { toggle, panel } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange,
    });
    const playerCount = fieldsetByRole(panel, 'player-count-filter');
    const aspect = fieldsetByRole(panel, 'aspect-filter');
    const two = checkboxByValue(playerCount, '2');
    const justice = checkboxByValue(aspect, 'JUSTICE');

    expect(query(toggle, '[data-role="filter-count"]')).toBeNull();

    setChecked(two, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [2], statuses: [], aspects: [] });
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(panel.querySelector('[data-role="player-count-filter"]')).toBe(playerCount);
    expect(panel.querySelector('[data-role="aspect-filter"]')).toBe(aspect);
    expect(toggle.isConnected).toBe(true);
    expect(panel.isConnected).toBe(true);

    setChecked(justice, true);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [2],
      statuses: [],
      aspects: ['JUSTICE'],
    });
    expect(textOf(countBadgeOf(toggle))).toBe('2');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (2 activos)');
    expect(panel.querySelector('[data-role="player-count-filter"]')).toBe(playerCount);
    expect(panel.querySelector('[data-role="aspect-filter"]')).toBe(aspect);
    expect(panel.dataset.expanded).toBe('false');

    setChecked(two, false);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [],
      statuses: [],
      aspects: ['JUSTICE'],
    });
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(panel.querySelector('[data-role="player-count-filter"]')).toBe(playerCount);
    expect(panel.querySelector('[data-role="aspect-filter"]')).toBe(aspect);

    setChecked(justice, false);
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [],
      statuses: [],
      aspects: [],
    });
    expect(query(toggle, '[data-role="filter-count"]')).toBeNull();
    expect(toggle.hasAttribute('aria-label')).toBe(false);
    expect(textOf(toggle)).toBe('Filtros');
    expect(panel.querySelector('[data-role="player-count-filter"]')).toBe(playerCount);
    expect(panel.querySelector('[data-role="aspect-filter"]')).toBe(aspect);
    expect(toggle.isConnected).toBe(true);
    expect(panel.isConnected).toBe(true);
  });
});

describe('createRunFilterPanel option containers', () => {
  const FILTERS: RunFilters = {
    playerCounts: [2],
    statuses: ['COMPLETED', 'LOST'],
    aspects: ['JUSTICE', 'POOL'],
  };

  const GROUP_EXPECTATIONS: Record<
    (typeof FILTER_ROLES)[number],
    { legend: string; checked: string[] }
  > = {
    'player-count-filter': { legend: 'Jugadores: 2', checked: ['2'] },
    'status-filter': { legend: 'Estado: Completada, Derrotada', checked: ['COMPLETED', 'LOST'] },
    'aspect-filter': { legend: 'Aspecto: Justicia, Masacrismo', checked: ['JUSTICE', 'POOL'] },
  };

  for (const role of FILTER_ROLES) {
    it(`wraps the ${role} option labels in one filter-options div after the legend`, () => {
      const root = mountPanel({ filters: FILTERS, onChange: vi.fn() });
      const fieldset = fieldsetByRole(root, role);
      const children = directChildrenOf(fieldset);

      expect(children[0]?.tagName).toBe('LEGEND');
      expect(
        children.filter((child) => child.matches('[data-role="filter-options"]')),
      ).toHaveLength(1);

      const options = filterOptionsChildOf(fieldset);
      expect(options).not.toBeNull();
      expect(options).toBeInstanceOf(HTMLElement);
      expect(options).toBeInstanceOf(HTMLDivElement);
      expect(options?.tagName).toBe('DIV');

      expect(children.filter((child) => child.tagName === 'LABEL')).toEqual([]);
    });

    it(`keeps the ${role} labels as direct children of its filter-options container`, () => {
      const root = mountPanel({ filters: FILTERS, onChange: vi.fn() });
      const fieldset = fieldsetByRole(root, role);
      const options = filterOptionsChildOf(fieldset);

      if (options === null) {
        throw new Error(
          `Expected fieldset data-role="${role}" to contain a [data-role="filter-options"] child`,
        );
      }

      const optionChildren = directChildrenOf(options);
      const fieldsetLabels = Array.from(fieldset.querySelectorAll('label'));
      const containerLabels = Array.from(
        fieldset.querySelectorAll('[data-role="filter-options"] > label'),
      );

      expect(optionChildren.length).toBeGreaterThan(0);
      expect(optionChildren.every((child) => child.tagName === 'LABEL')).toBe(true);
      expect(optionChildren).toHaveLength(fieldsetLabels.length);
      expect(optionChildren).toHaveLength(containerLabels.length);

      optionChildren.forEach((child, index) => {
        expect(child).toBe(fieldsetLabels[index]);
        expect(child).toBe(containerLabels[index]);
        expect(child.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
      });

      expect(optionChildren).toHaveLength(checkboxesIn(fieldset).length);
    });

    it(`preserves the ${role} legend and checked values from the filters`, () => {
      const root = mountPanel({ filters: FILTERS, onChange: vi.fn() });
      const fieldset = fieldsetByRole(root, role);
      const expected = GROUP_EXPECTATIONS[role];

      expect(legendTextOf(fieldset)).toBe(expected.legend);
      expect(checkedValues(fieldset)).toEqual(expected.checked);
    });
  }
});

describe('createRunFilterPanel group dropdowns', () => {
  it('renders a closed native group trigger inside each fieldset legend wired to its options container', () => {
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });
    const expectedNames: Record<FilterGroupRole, string> = {
      'player-count-filter': 'Jugadores',
      'status-filter': 'Estado',
      'aspect-filter': 'Aspecto',
    };

    for (const role of FILTER_ROLES) {
      const fieldset = fieldsetByRole(root, role);
      const legend = directLegendOf(fieldset);
      const triggers = legend.querySelectorAll<HTMLElement>('[data-role="filter-group-toggle"]');
      expect(triggers, role).toHaveLength(1);

      const trigger = triggers[0];
      expect(trigger, role).toBeInstanceOf(HTMLButtonElement);
      if (!(trigger instanceof HTMLButtonElement)) {
        throw new Error(`Expected the ${role} filter-group-toggle trigger to be a <button>`);
      }
      expect(trigger.type, role).toBe('button');
      expect(trigger.dataset.action, role).toBe('toggle-filter-group');
      expect(textOf(trigger), role).toBe(expectedNames[role]);
      expect(trigger.getAttribute('aria-expanded'), role).toBe('false');
      expect(legendTextOf(fieldset), role).toBe(expectedNames[role]);

      const options = filterOptionsOf(fieldset);
      expect(options.dataset.expanded, role).toBe('false');
      expect(options.id, role).not.toBe('');
      expect(trigger.getAttribute('aria-controls'), role).toBe(options.id);

      const optionLabels = directChildrenOf(options);
      const checkboxes = checkboxesIn(fieldset);
      const optionCheckboxes = Array.from(
        options.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
      );
      expect(optionLabels.length, role).toBeGreaterThan(0);
      expect(optionLabels.every((child) => child.tagName === 'LABEL'), role).toBe(true);
      expect(optionLabels, role).toHaveLength(checkboxes.length);
      expect(optionCheckboxes, role).toHaveLength(checkboxes.length);
      optionCheckboxes.forEach((checkbox, index) => {
        expect(checkbox, `${role} option ${index}`).toBe(checkboxes[index]);
      });
    }
  });

  it('gives every group options container a non-empty distinct id and fresh ids on another panel', () => {
    const firstRoot = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });
    const firstIds = FILTER_ROLES.map((role) => {
      const fieldset = fieldsetByRole(firstRoot, role);
      const trigger = groupTriggerOf(fieldset);
      const options = filterOptionsOf(fieldset);
      expect(options.id, role).not.toBe('');
      expect(trigger.getAttribute('aria-controls'), role).toBe(options.id);
      return options.id;
    });

    expect(new Set(firstIds).size).toBe(FILTER_ROLES.length);

    const secondRoot = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });
    const secondIds = FILTER_ROLES.map((role) => {
      const fieldset = fieldsetByRole(secondRoot, role);
      const trigger = groupTriggerOf(fieldset);
      const options = filterOptionsOf(fieldset);
      expect(options.id, role).not.toBe('');
      expect(trigger.getAttribute('aria-controls'), role).toBe(options.id);
      return options.id;
    });

    expect(new Set(secondIds).size).toBe(FILTER_ROLES.length);
    expect(secondIds.some((id) => firstIds.includes(id))).toBe(false);
  });

  it('shows checked option labels in option order in each group trigger and legend', () => {
    const root = mountPanel({
      filters: {
        playerCounts: [2, 4],
        statuses: ['COMPLETED', 'LOST'],
        aspects: ['JUSTICE', 'POOL'],
      },
      onChange: vi.fn(),
    });
    const expected: Record<FilterGroupRole, string> = {
      'player-count-filter': 'Jugadores: 2, 4',
      'status-filter': 'Estado: Completada, Derrotada',
      'aspect-filter': 'Aspecto: Justicia, Masacrismo',
    };

    for (const role of FILTER_ROLES) {
      const fieldset = fieldsetByRole(root, role);
      const trigger = groupTriggerOf(fieldset);
      expect(textOf(trigger), role).toBe(expected[role]);
      expect(legendTextOf(fieldset), role).toBe(expected[role]);
    }
  });

  it('keeps bare group names for groups with nothing checked', () => {
    const root = mountPanel({
      filters: { playerCounts: [1], statuses: [], aspects: [] },
      onChange: vi.fn(),
    });
    const expected: Record<FilterGroupRole, string> = {
      'player-count-filter': 'Jugadores: 1',
      'status-filter': 'Estado',
      'aspect-filter': 'Aspecto',
    };

    for (const role of FILTER_ROLES) {
      const fieldset = fieldsetByRole(root, role);
      const trigger = groupTriggerOf(fieldset);
      expect(textOf(trigger), role).toBe(expected[role]);
      expect(legendTextOf(fieldset), role).toBe(expected[role]);
    }
  });

  it('toggles each group independently without changing filters, checkboxes or focus', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const onGroupExpandedChange = vi.fn<(role: FilterGroupRole, expanded: boolean) => void>();
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange,
      onGroupExpandedChange,
    });
    const playerFieldset = fieldsetByRole(root, 'player-count-filter');
    const statusFieldset = fieldsetByRole(root, 'status-filter');
    const aspectFieldset = fieldsetByRole(root, 'aspect-filter');
    const playerTrigger = groupTriggerOf(playerFieldset);
    const statusTrigger = groupTriggerOf(statusFieldset);
    const aspectTrigger = groupTriggerOf(aspectFieldset);
    const playerOptions = filterOptionsOf(playerFieldset);
    const statusOptions = filterOptionsOf(statusFieldset);
    const aspectOptions = filterOptionsOf(aspectFieldset);

    statusTrigger.focus();
    expect(document.activeElement).toBe(statusTrigger);
    statusTrigger.click();

    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');
    expect(playerTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(playerOptions.dataset.expanded).toBe('false');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(aspectOptions.dataset.expanded).toBe('false');
    expect(onGroupExpandedChange).toHaveBeenCalledTimes(1);
    expect(onGroupExpandedChange).toHaveBeenNthCalledWith(1, 'status-filter', true);
    expect(onChange).not.toHaveBeenCalled();
    expect(checkedValues(playerFieldset)).toEqual([]);
    expect(checkedValues(statusFieldset)).toEqual([]);
    expect(checkedValues(aspectFieldset)).toEqual([]);
    expect(document.activeElement).toBe(statusTrigger);

    aspectTrigger.focus();
    aspectTrigger.click();

    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(aspectOptions.dataset.expanded).toBe('true');
    expect(playerTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(playerOptions.dataset.expanded).toBe('false');
    expect(onGroupExpandedChange).toHaveBeenCalledTimes(2);
    expect(onGroupExpandedChange).toHaveBeenNthCalledWith(2, 'aspect-filter', true);
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(aspectTrigger);

    statusTrigger.focus();
    statusTrigger.click();

    expect(statusTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(statusOptions.dataset.expanded).toBe('false');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(aspectOptions.dataset.expanded).toBe('true');
    expect(playerTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(playerOptions.dataset.expanded).toBe('false');
    expect(onGroupExpandedChange).toHaveBeenCalledTimes(3);
    expect(onGroupExpandedChange).toHaveBeenLastCalledWith('status-filter', false);
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(statusTrigger);
  });

  it('restores only the groups listed in expandedGroups without notifying during creation', () => {
    const onGroupExpandedChange = vi.fn<(role: FilterGroupRole, expanded: boolean) => void>();
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
      expandedGroups: ['status-filter'],
      onGroupExpandedChange,
    });
    const expectedExpanded: Record<FilterGroupRole, boolean> = {
      'player-count-filter': false,
      'status-filter': true,
      'aspect-filter': false,
    };

    for (const role of FILTER_ROLES) {
      const fieldset = fieldsetByRole(root, role);
      const trigger = groupTriggerOf(fieldset);
      const options = filterOptionsOf(fieldset);
      const expanded = String(expectedExpanded[role]);
      expect(trigger.getAttribute('aria-expanded'), role).toBe(expanded);
      expect(options.dataset.expanded, role).toBe(expanded);
    }

    expect(onGroupExpandedChange).not.toHaveBeenCalled();
  });

  it('updates trigger summaries in option order on checkbox changes without remounting or collapsing', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange });
    const playerFieldset = fieldsetByRole(root, 'player-count-filter');
    const statusFieldset = fieldsetByRole(root, 'status-filter');
    const aspectFieldset = fieldsetByRole(root, 'aspect-filter');
    const playerTrigger = groupTriggerOf(playerFieldset);
    const statusTrigger = groupTriggerOf(statusFieldset);
    const aspectTrigger = groupTriggerOf(aspectFieldset);
    const statusOptions = filterOptionsOf(statusFieldset);
    const lost = checkboxByValue(statusFieldset, 'LOST');
    const completed = checkboxByValue(statusFieldset, 'COMPLETED');

    statusTrigger.click();
    expect(textOf(statusTrigger)).toBe('Estado');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');

    setChecked(lost, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: ['LOST'], aspects: [] });
    expect(textOf(statusTrigger)).toBe('Estado: Derrotada');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');
    expect(textOf(playerTrigger)).toBe('Jugadores');
    expect(textOf(aspectTrigger)).toBe('Aspecto');

    setChecked(completed, true);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [],
      statuses: ['COMPLETED', 'LOST'],
      aspects: [],
    });
    expect(textOf(statusTrigger)).toBe('Estado: Completada, Derrotada');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');

    setChecked(lost, false);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [],
      statuses: ['COMPLETED'],
      aspects: [],
    });
    expect(textOf(statusTrigger)).toBe('Estado: Completada');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');

    setChecked(completed, false);
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: [], aspects: [] });
    expect(textOf(statusTrigger)).toBe('Estado');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');

    expect(fieldsetByRole(root, 'player-count-filter')).toBe(playerFieldset);
    expect(fieldsetByRole(root, 'status-filter')).toBe(statusFieldset);
    expect(fieldsetByRole(root, 'aspect-filter')).toBe(aspectFieldset);
    expect(groupTriggerOf(statusFieldset)).toBe(statusTrigger);
    expect(filterOptionsOf(statusFieldset)).toBe(statusOptions);
    expect(checkboxByValue(statusFieldset, 'LOST')).toBe(lost);
    expect(checkboxByValue(statusFieldset, 'COMPLETED')).toBe(completed);
    expect(playerTrigger.isConnected).toBe(true);
    expect(aspectTrigger.isConnected).toBe(true);
  });
});

describe('createRunFilterDisclosure group dropdown pass-through', () => {
  it('forwards expandedGroups and onGroupExpandedChange and keeps summaries and count in sync', () => {
    const onChange = vi.fn<(filters: RunFilters) => void>();
    const onGroupExpandedChange = vi.fn<(role: FilterGroupRole, expanded: boolean) => void>();
    const { toggle, panel } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange,
      expandedGroups: ['aspect-filter'],
      onGroupExpandedChange,
    });
    const aspectFieldset = fieldsetByRole(panel, 'aspect-filter');
    const statusFieldset = fieldsetByRole(panel, 'status-filter');
    const aspectTrigger = groupTriggerOf(aspectFieldset);
    const aspectOptions = filterOptionsOf(aspectFieldset);
    const statusTrigger = groupTriggerOf(statusFieldset);
    const statusOptions = filterOptionsOf(statusFieldset);

    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(aspectOptions.dataset.expanded).toBe('true');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(statusOptions.dataset.expanded).toBe('false');
    expect(onGroupExpandedChange).not.toHaveBeenCalled();

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(query(toggle, '[data-role="filter-count"]')).toBeNull();

    statusTrigger.focus();
    statusTrigger.click();

    expect(onGroupExpandedChange).toHaveBeenCalledTimes(1);
    expect(onGroupExpandedChange).toHaveBeenLastCalledWith('status-filter', true);
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(aspectOptions.dataset.expanded).toBe('true');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(query(toggle, '[data-role="filter-count"]')).toBeNull();
    expect(toggle.hasAttribute('aria-label')).toBe(false);
    expect(onChange).not.toHaveBeenCalled();

    const completed = checkboxByValue(statusFieldset, 'COMPLETED');
    setChecked(completed, true);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({
      playerCounts: [],
      statuses: ['COMPLETED'],
      aspects: [],
    });
    expect(textOf(statusTrigger)).toBe('Estado: Completada');
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(statusOptions.dataset.expanded).toBe('true');
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(aspectOptions.dataset.expanded).toBe('true');
    expect(toggle.isConnected).toBe(true);
    expect(panel.isConnected).toBe(true);
    expect(groupTriggerOf(fieldsetByRole(panel, 'aspect-filter'))).toBe(aspectTrigger);
    expect(groupTriggerOf(fieldsetByRole(panel, 'status-filter'))).toBe(statusTrigger);
    expect(filterOptionsOf(fieldsetByRole(panel, 'status-filter'))).toBe(statusOptions);
    expect(panel.querySelector('[data-role="status-filter"]')).toBe(statusFieldset);
    expect(panel.querySelector('[data-role="aspect-filter"]')).toBe(aspectFieldset);
  });
});

describe('createRunFilterPanel campaign group', () => {
  it('keeps rendering only the three base groups without a campaign group', () => {
    const root = mountPanel({ filters: DEFAULT_RUN_FILTERS, onChange: vi.fn() });

    expect(root.querySelectorAll('fieldset')).toHaveLength(3);
    expect(root.querySelectorAll('[data-role="filter-group-toggle"]')).toHaveLength(3);
    expect(query(root, '[data-role="campaign-filter"]')).toBeNull();
  });

  it('renders the campaign group first with its trigger, options and checked values', () => {
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['002', '001'] },
    });

    expect(root.querySelectorAll('fieldset')).toHaveLength(4);
    const topLevelChildren = directChildrenOf(root);
    const topLevelFieldsets = topLevelChildren.filter(
      (child): child is HTMLFieldSetElement => child instanceof HTMLFieldSetElement,
    );
    expect(topLevelFieldsets).toHaveLength(4);
    expect(topLevelFieldsets.map((fieldset) => fieldset.dataset.role)).toEqual([
      'campaign-filter',
      'player-count-filter',
      'status-filter',
      'aspect-filter',
    ]);
    expect(topLevelChildren[0]).toBe(topLevelFieldsets[0]);

    const campaignFieldset = fieldsetByRole(root, 'campaign-filter');
    expect(campaignFieldset).toBe(topLevelFieldsets[0]);

    const legend = directLegendOf(campaignFieldset);
    expect(legend.querySelectorAll('[data-role="filter-group-toggle"]')).toHaveLength(1);
    const trigger = groupTriggerOf(campaignFieldset);
    expect(trigger.type).toBe('button');
    expect(trigger.dataset.action).toBe('toggle-filter-group');
    expect(textOf(trigger)).toBe('Campaña: La Tiranía de Cráneo Rojo, La Sombra del Titán Loco');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(legendTextOf(campaignFieldset)).toBe(textOf(trigger));

    const options = filterOptionsOf(campaignFieldset);
    expect(campaignFieldset.contains(options)).toBe(true);
    expect(options.dataset.expanded).toBe('false');
    expect(options.id).not.toBe('');
    expect(trigger.getAttribute('aria-controls')).toBe(options.id);

    const optionLabels = directChildrenOf(options);
    expect(optionLabels).toHaveLength(CAMPAIGN_OPTIONS.length);
    expect(optionLabels.every((child) => child.tagName === 'LABEL')).toBe(true);
    const optionCheckboxes = Array.from(
      options.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    );
    expect(optionCheckboxes.map((checkbox) => checkbox.value)).toEqual(
      CAMPAIGN_OPTIONS.map((option) => option.value),
    );
    optionLabels.forEach((label, index) => {
      expect(label.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
      expect(label.contains(optionCheckboxes[index])).toBe(true);
    });
    expect(checkboxEntries(campaignFieldset)).toEqual(
      CAMPAIGN_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
    );
    expect(checkedValues(campaignFieldset)).toEqual(['001', '002']);
    expect(checkboxByValue(campaignFieldset, '001').checked).toBe(true);
    expect(checkboxByValue(campaignFieldset, '002').checked).toBe(true);
    expect(checkboxByValue(campaignFieldset, 'unknown').checked).toBe(false);

    const allOptionsIds = ALL_FILTER_ROLES.map((role) => {
      const fieldset = fieldsetByRole(root, role);
      const optionsContainer = filterOptionsOf(fieldset);
      const groupTrigger = groupTriggerOf(fieldset);
      expect(optionsContainer.id, role).not.toBe('');
      expect(groupTrigger.getAttribute('aria-controls'), role).toBe(optionsContainer.id);
      return optionsContainer.id;
    });
    expect(new Set(allOptionsIds).size).toBe(ALL_FILTER_ROLES.length);
  });

  it('shows the bare Campaña summary when no campaign is selected', () => {
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: [] },
    });
    const campaignFieldset = fieldsetByRole(root, 'campaign-filter');

    expect(textOf(groupTriggerOf(campaignFieldset))).toBe('Campaña');
    expect(legendTextOf(campaignFieldset)).toBe('Campaña');
    expect(checkedValues(campaignFieldset)).toEqual([]);
  });

  it('restores only the campaign group when expandedGroups includes campaign-filter', () => {
    const onGroupExpandedChange = vi.fn<(role: AnyFilterGroupRole, expanded: boolean) => void>();
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: [] },
      expandedGroups: ['campaign-filter'],
      onGroupExpandedChange,
    });
    const campaignFieldset = fieldsetByRole(root, 'campaign-filter');
    expect(groupTriggerOf(campaignFieldset).getAttribute('aria-expanded')).toBe('true');
    expect(filterOptionsOf(campaignFieldset).dataset.expanded).toBe('true');

    for (const role of FILTER_ROLES) {
      const fieldset = fieldsetByRole(root, role);
      expect(groupTriggerOf(fieldset).getAttribute('aria-expanded'), role).toBe('false');
      expect(filterOptionsOf(fieldset).dataset.expanded, role).toBe('false');
    }

    expect(onGroupExpandedChange).not.toHaveBeenCalled();
  });

  it('toggles the campaign trigger independently without changing filters, checkboxes or focus', () => {
    const onChange = vi.fn<RunFilterChangeHandler>();
    const onGroupExpandedChange = vi.fn<(role: AnyFilterGroupRole, expanded: boolean) => void>();
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange,
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['001'] },
      onGroupExpandedChange,
    });
    const campaignFieldset = fieldsetByRole(root, 'campaign-filter');
    const campaignTrigger = groupTriggerOf(campaignFieldset);
    const campaignOptions = filterOptionsOf(campaignFieldset);
    const baseGroups = FILTER_ROLES.map((role) => {
      const fieldset = fieldsetByRole(root, role);
      return { fieldset, trigger: groupTriggerOf(fieldset), options: filterOptionsOf(fieldset) };
    });

    campaignTrigger.focus();
    expect(document.activeElement).toBe(campaignTrigger);
    campaignTrigger.click();

    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(campaignOptions.dataset.expanded).toBe('true');
    for (const group of baseGroups) {
      expect(group.trigger.getAttribute('aria-expanded')).toBe('false');
      expect(group.options.dataset.expanded).toBe('false');
      expect(checkedValues(group.fieldset)).toEqual([]);
    }
    expect(onGroupExpandedChange).toHaveBeenCalledTimes(1);
    expect(onGroupExpandedChange).toHaveBeenLastCalledWith('campaign-filter', true);
    expect(onChange).not.toHaveBeenCalled();
    expect(checkedValues(campaignFieldset)).toEqual(['001']);
    expect(document.activeElement).toBe(campaignTrigger);

    campaignTrigger.click();

    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(campaignOptions.dataset.expanded).toBe('false');
    expect(onGroupExpandedChange).toHaveBeenCalledTimes(2);
    expect(onGroupExpandedChange).toHaveBeenLastCalledWith('campaign-filter', false);
    expect(onChange).not.toHaveBeenCalled();
    expect(checkedValues(campaignFieldset)).toEqual(['001']);
    expect(document.activeElement).toBe(campaignTrigger);
  });

  it('reports base filters and campaign values in option order on every change', () => {
    const onChange = vi.fn<RunFilterChangeHandler>();
    const root = mountPanel({
      filters: DEFAULT_RUN_FILTERS,
      onChange,
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['001'] },
    });
    const campaignFieldset = fieldsetByRole(root, 'campaign-filter');
    const campaignTrigger = groupTriggerOf(campaignFieldset);
    const campaignOptions = filterOptionsOf(campaignFieldset);
    const statusFieldset = fieldsetByRole(root, 'status-filter');
    const statusTrigger = groupTriggerOf(statusFieldset);

    setChecked(checkboxByValue(campaignFieldset, '001'), false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: [], aspects: [] }, []);
    expect(textOf(campaignTrigger)).toBe('Campaña');

    setChecked(checkboxByValue(campaignFieldset, '002'), true);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: [], aspects: [] }, [
      '002',
    ]);
    expect(textOf(campaignTrigger)).toBe('Campaña: La Sombra del Titán Loco');

    setChecked(checkboxByValue(campaignFieldset, 'unknown'), true);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: [], aspects: [] }, [
      '002',
      'unknown',
    ]);
    expect(textOf(campaignTrigger)).toBe(
      'Campaña: La Sombra del Titán Loco, Campaña no disponible',
    );

    setChecked(checkboxByValue(statusFieldset, 'COMPLETED'), true);
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(onChange).toHaveBeenLastCalledWith(
      { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      ['002', 'unknown'],
    );
    expect(textOf(statusTrigger)).toBe('Estado: Completada');
    expect(textOf(campaignTrigger)).toBe(
      'Campaña: La Sombra del Titán Loco, Campaña no disponible',
    );

    setChecked(checkboxByValue(campaignFieldset, '002'), false);
    expect(onChange).toHaveBeenCalledTimes(5);
    expect(onChange).toHaveBeenLastCalledWith(
      { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      ['unknown'],
    );
    setChecked(checkboxByValue(campaignFieldset, 'unknown'), false);
    expect(onChange).toHaveBeenCalledTimes(6);
    expect(onChange).toHaveBeenLastCalledWith(
      { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      [],
    );
    expect(textOf(campaignTrigger)).toBe('Campaña');

    setChecked(checkboxByValue(statusFieldset, 'COMPLETED'), false);
    expect(onChange).toHaveBeenCalledTimes(7);
    expect(onChange).toHaveBeenLastCalledWith({ playerCounts: [], statuses: [], aspects: [] }, []);
    expect(textOf(statusTrigger)).toBe('Estado');
    expect(textOf(campaignTrigger)).toBe('Campaña');

    expect(fieldsetByRole(root, 'campaign-filter')).toBe(campaignFieldset);
    expect(groupTriggerOf(fieldsetByRole(root, 'campaign-filter'))).toBe(campaignTrigger);
    expect(filterOptionsOf(fieldsetByRole(root, 'campaign-filter'))).toBe(campaignOptions);
    expect(campaignTrigger.isConnected).toBe(true);
    expect(campaignOptions.isConnected).toBe(true);
  });
});

describe('createRunFilterDisclosure campaign group', () => {
  it('includes campaign selections in the initial badge, accessible name and summary', () => {
    const { toggle, panel } = mountDisclosure({
      filters: { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      onChange: vi.fn(),
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['001', '002'] },
    });
    const campaignFieldset = fieldsetByRole(panel, 'campaign-filter');
    const campaignTrigger = groupTriggerOf(campaignFieldset);

    expect(textOf(countBadgeOf(toggle))).toBe('3');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (3 activos)');
    expect(textOf(campaignTrigger)).toBe(
      'Campaña: La Tiranía de Cráneo Rojo, La Sombra del Titán Loco',
    );
    expect(checkedValues(campaignFieldset)).toEqual(['001', '002']);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panel.dataset.expanded).toBe('false');
  });

  it('updates the badge and summary on changes without remounting, then clears them', () => {
    const onChange = vi.fn<RunFilterChangeHandler>();
    const { toggle, panel } = mountDisclosure({
      filters: { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      onChange,
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['001', '002'] },
    });
    const campaignFieldset = fieldsetByRole(panel, 'campaign-filter');
    const campaignTrigger = groupTriggerOf(campaignFieldset);
    const campaignOptions = filterOptionsOf(campaignFieldset);
    const statusFieldset = fieldsetByRole(panel, 'status-filter');

    setChecked(checkboxByValue(campaignFieldset, 'unknown'), true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(
      { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      ['001', '002', 'unknown'],
    );
    expect(textOf(countBadgeOf(toggle))).toBe('4');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (4 activos)');
    expect(textOf(campaignTrigger)).toBe(
      'Campaña: La Tiranía de Cráneo Rojo, La Sombra del Titán Loco, Campaña no disponible',
    );
    expect(panel.querySelector('[data-role="campaign-filter"]')).toBe(campaignFieldset);
    expect(groupTriggerOf(fieldsetByRole(panel, 'campaign-filter'))).toBe(campaignTrigger);
    expect(filterOptionsOf(fieldsetByRole(panel, 'campaign-filter'))).toBe(campaignOptions);
    expect(toggle.isConnected).toBe(true);
    expect(panel.isConnected).toBe(true);

    setChecked(checkboxByValue(campaignFieldset, '001'), false);
    setChecked(checkboxByValue(campaignFieldset, '002'), false);
    setChecked(checkboxByValue(campaignFieldset, 'unknown'), false);
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(onChange).toHaveBeenLastCalledWith(
      { playerCounts: [], statuses: ['COMPLETED'], aspects: [] },
      [],
    );
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(textOf(campaignTrigger)).toBe('Campaña');

    setChecked(checkboxByValue(statusFieldset, 'COMPLETED'), false);
    expect(onChange).toHaveBeenCalledTimes(5);
    expect(onChange).toHaveBeenLastCalledWith(
      { playerCounts: [], statuses: [], aspects: [] },
      [],
    );
    expect(query(toggle, '[data-role="filter-count"]')).toBeNull();
    expect(toggle.hasAttribute('aria-label')).toBe(false);
    expect(textOf(toggle)).toBe('Filtros');
    expect(textOf(campaignTrigger)).toBe('Campaña');
    expect(panel.querySelector('[data-role="campaign-filter"]')).toBe(campaignFieldset);
    expect(panel.querySelector('[data-role="status-filter"]')).toBe(statusFieldset);
    expect(toggle.isConnected).toBe(true);
    expect(panel.isConnected).toBe(true);
  });

  it('shows a singular badge for a campaign-only selection', () => {
    const { toggle } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange: vi.fn(),
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['001'] },
    });

    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
  });

  it('forwards expandedGroups and campaign toggle callbacks without changing the Filtros state or count', () => {
    const onChange = vi.fn<RunFilterChangeHandler>();
    const onGroupExpandedChange = vi.fn<(role: AnyFilterGroupRole, expanded: boolean) => void>();
    const { toggle, panel } = mountDisclosure({
      filters: DEFAULT_RUN_FILTERS,
      onChange,
      campaignGroup: { options: CAMPAIGN_OPTIONS, selectedValues: ['001'] },
      expandedGroups: ['campaign-filter'],
      onGroupExpandedChange,
    });
    const campaignFieldset = fieldsetByRole(panel, 'campaign-filter');
    const campaignTrigger = groupTriggerOf(campaignFieldset);
    const campaignOptions = filterOptionsOf(campaignFieldset);

    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(campaignOptions.dataset.expanded).toBe('true');
    for (const role of FILTER_ROLES) {
      const fieldset = fieldsetByRole(panel, role);
      expect(groupTriggerOf(fieldset).getAttribute('aria-expanded'), role).toBe('false');
      expect(filterOptionsOf(fieldset).dataset.expanded, role).toBe('false');
    }
    expect(onGroupExpandedChange).not.toHaveBeenCalled();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');

    campaignTrigger.focus();
    campaignTrigger.click();

    expect(onGroupExpandedChange).toHaveBeenCalledTimes(1);
    expect(onGroupExpandedChange).toHaveBeenLastCalledWith('campaign-filter', false);
    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(campaignOptions.dataset.expanded).toBe('false');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(campaignTrigger);

    campaignTrigger.click();

    expect(onGroupExpandedChange).toHaveBeenCalledTimes(2);
    expect(onGroupExpandedChange).toHaveBeenLastCalledWith('campaign-filter', true);
    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(campaignOptions.dataset.expanded).toBe('true');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(textOf(countBadgeOf(toggle))).toBe('1');
    expect(toggle.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(campaignTrigger);
  });
});
