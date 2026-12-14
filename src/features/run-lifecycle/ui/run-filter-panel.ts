import { CAMPAIGN_STATUSES, type CampaignStatus } from '../domain/campaign-run';
import type { RunFilters } from '../domain/run-filters';
import { ASPECT_LABELS, STATUS_LABELS } from '../domain/run-labels';

export interface RunFilterPanelOptions {
  readonly filters: RunFilters;
  readonly onChange: (filters: RunFilters) => void;
}

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

const PLAYER_COUNT_OPTIONS: readonly SelectOption[] = [1, 2, 3, 4].map((count) => ({
  value: String(count),
  label: String(count),
}));

const STATUS_OPTIONS: readonly SelectOption[] = CAMPAIGN_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const ASPECT_OPTIONS: readonly SelectOption[] = Object.entries(ASPECT_LABELS).map(
  ([value, label]) => ({ value, label }),
);

const ALL_OPTION: SelectOption = { value: '', label: 'Todos' };

function createSelect(
  role: string,
  options: readonly SelectOption[],
  initialValue: string,
): HTMLSelectElement {
  const select = document.createElement('select');
  select.dataset.role = role;

  for (const { value, label } of [ALL_OPTION, ...options]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  }

  select.value = initialValue;
  return select;
}

function createField(labelText: string, select: HTMLSelectElement): HTMLLabelElement {
  const label = document.createElement('label');
  const text = document.createElement('span');
  text.textContent = labelText;
  label.append(text, select);
  return label;
}

function isCampaignStatus(value: string): value is CampaignStatus {
  return (CAMPAIGN_STATUSES as readonly string[]).includes(value);
}

function playerCountFrom(value: string): number | null {
  if (value === '') return null;
  const count = Number(value);
  return Number.isInteger(count) && count >= 1 && count <= 4 ? count : null;
}

export function createRunFilterPanel(options: RunFilterPanelOptions): HTMLElement {
  const root = document.createElement('div');
  root.dataset.role = 'run-filter-panel';

  const playerCountSelect = createSelect(
    'player-count-filter',
    PLAYER_COUNT_OPTIONS,
    options.filters.playerCount === null ? '' : String(options.filters.playerCount),
  );
  const statusSelect = createSelect('status-filter', STATUS_OPTIONS, options.filters.status ?? '');
  const aspectSelect = createSelect('aspect-filter', ASPECT_OPTIONS, options.filters.aspect ?? '');

  root.append(
    createField('Jugadores', playerCountSelect),
    createField('Estado', statusSelect),
    createField('Aspecto', aspectSelect),
  );

  root.addEventListener('change', () => {
    const statusValue = statusSelect.value;
    const aspectValue = aspectSelect.value;
    options.onChange({
      playerCount: playerCountFrom(playerCountSelect.value),
      status: isCampaignStatus(statusValue) ? statusValue : null,
      aspect: aspectValue === '' ? null : aspectValue,
    });
  });

  return root;
}
