import { CAMPAIGN_STATUSES, type CampaignStatus, type HeroAspect } from '../domain/campaign-run';
import type { RunFilters } from '../domain/run-filters';
import { ASPECT_LABELS, STATUS_LABELS } from '../domain/run-labels';

export interface RunFilterPanelOptions {
  readonly filters: RunFilters;
  readonly onChange: (filters: RunFilters) => void;
}

interface CheckboxOption {
  readonly value: string;
  readonly label: string;
}

const PLAYER_COUNT_OPTIONS: readonly CheckboxOption[] = [1, 2, 3, 4].map((count) => ({
  value: String(count),
  label: String(count),
}));

const STATUS_OPTIONS: readonly CheckboxOption[] = CAMPAIGN_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const ASPECT_OPTIONS: readonly CheckboxOption[] = Object.entries(ASPECT_LABELS).map(
  ([value, label]) => ({ value, label }),
);

function createCheckboxField(
  role: string,
  legendText: string,
  options: readonly CheckboxOption[],
  checkedValues: readonly string[],
): HTMLFieldSetElement {
  const fieldset = document.createElement('fieldset');
  fieldset.dataset.role = role;

  const legend = document.createElement('legend');
  legend.textContent = legendText;
  fieldset.append(legend);

  for (const { value, label: optionLabel } of options) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = value;
    checkbox.checked = checkedValues.includes(value);

    const text = document.createElement('span');
    text.textContent = optionLabel;

    label.append(checkbox, text);
    fieldset.append(label);
  }

  return fieldset;
}

function checkedValuesOf(fieldset: HTMLFieldSetElement): string[] {
  return Array.from(fieldset.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);
}

function isCampaignStatus(value: string): value is CampaignStatus {
  return (CAMPAIGN_STATUSES as readonly string[]).includes(value);
}

function isHeroAspect(value: string): value is HeroAspect {
  return Object.prototype.hasOwnProperty.call(ASPECT_LABELS, value);
}

export function createRunFilterPanel(options: RunFilterPanelOptions): HTMLElement {
  const root = document.createElement('div');
  root.dataset.role = 'run-filter-panel';

  const playerCountField = createCheckboxField(
    'player-count-filter',
    'Jugadores',
    PLAYER_COUNT_OPTIONS,
    options.filters.playerCounts.map(String),
  );
  const statusField = createCheckboxField(
    'status-filter',
    'Estado',
    STATUS_OPTIONS,
    options.filters.statuses,
  );
  const aspectField = createCheckboxField(
    'aspect-filter',
    'Aspecto',
    ASPECT_OPTIONS,
    options.filters.aspects,
  );

  root.append(playerCountField, statusField, aspectField);

  root.addEventListener('change', () => {
    options.onChange({
      playerCounts: checkedValuesOf(playerCountField).map(Number),
      statuses: checkedValuesOf(statusField).filter(isCampaignStatus),
      aspects: checkedValuesOf(aspectField).filter(isHeroAspect),
    });
  });

  return root;
}
