import { CAMPAIGN_STATUSES, type CampaignStatus, type HeroAspect } from '../domain/campaign-run';
import { countActiveRunFilters, type RunFilters } from '../domain/run-filters';
import { ASPECT_LABELS, STATUS_LABELS } from '../domain/run-labels';

export type RunFilterGroupRole =
  | 'campaign-filter'
  | 'player-count-filter'
  | 'status-filter'
  | 'aspect-filter';

export interface RunFilterCampaignOption {
  readonly value: string;
  readonly label: string;
}

export interface RunFilterCampaignGroupOptions {
  readonly options: readonly RunFilterCampaignOption[];
  readonly selectedValues: readonly string[];
}

export type RunFilterChangeHandler = (filters: RunFilters, campaigns?: readonly string[]) => void;

export interface RunFilterPanelOptions {
  readonly filters: RunFilters;
  readonly onChange: RunFilterChangeHandler;
  readonly expandedGroups?: readonly RunFilterGroupRole[];
  readonly onGroupExpandedChange?: (role: RunFilterGroupRole, expanded: boolean) => void;
  readonly campaignGroup?: RunFilterCampaignGroupOptions;
}

export interface RunFilterDisclosureOptions extends RunFilterPanelOptions {
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
}

export interface RunFilterDisclosure {
  readonly toggle: HTMLButtonElement;
  readonly panel: HTMLElement;
}

let disclosureCounter = 0;
let groupOptionsCounter = 0;

interface CheckboxOption {
  readonly value: string;
  readonly label: string;
}

interface CheckboxField {
  readonly role: RunFilterGroupRole;
  readonly legendText: string;
  readonly fieldset: HTMLFieldSetElement;
  readonly trigger: HTMLButtonElement;
  readonly optionsContainer: HTMLDivElement;
  readonly options: readonly CheckboxOption[];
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

function createGroupToggle(optionsId: string, expanded: boolean): HTMLButtonElement {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.dataset.role = 'filter-group-toggle';
  trigger.dataset.action = 'toggle-filter-group';
  trigger.setAttribute('aria-controls', optionsId);
  trigger.setAttribute('aria-expanded', String(expanded));
  return trigger;
}

function syncGroupSummary(
  trigger: HTMLButtonElement,
  legendText: string,
  options: readonly CheckboxOption[],
  checkedValues: readonly string[],
): void {
  const checkedLabels = options
    .filter((option) => checkedValues.includes(option.value))
    .map((option) => option.label);
  trigger.textContent =
    checkedLabels.length === 0 ? legendText : `${legendText}: ${checkedLabels.join(', ')}`;
}

function createCheckboxField(
  role: RunFilterGroupRole,
  legendText: string,
  options: readonly CheckboxOption[],
  checkedValues: readonly string[],
  expanded: boolean,
): CheckboxField {
  groupOptionsCounter += 1;
  const optionsId = `run-filter-options-${groupOptionsCounter}`;

  const fieldset = document.createElement('fieldset');
  fieldset.dataset.role = role;

  const legend = document.createElement('legend');
  const trigger = createGroupToggle(optionsId, expanded);
  legend.append(trigger);
  fieldset.append(legend);

  const optionsContainer = document.createElement('div');
  optionsContainer.id = optionsId;
  optionsContainer.dataset.role = 'filter-options';
  optionsContainer.dataset.expanded = String(expanded);

  for (const { value, label: optionLabel } of options) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = value;
    checkbox.checked = checkedValues.includes(value);

    const text = document.createElement('span');
    text.textContent = optionLabel;

    label.append(checkbox, text);
    optionsContainer.append(label);
  }

  fieldset.append(optionsContainer);
  syncGroupSummary(trigger, legendText, options, checkedValues);

  return { role, legendText, fieldset, trigger, optionsContainer, options };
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

function notifyFilterChange(
  handler: RunFilterChangeHandler,
  filters: RunFilters,
  campaigns?: readonly string[],
): void {
  if (campaigns === undefined) {
    handler(filters);
    return;
  }
  handler(filters, campaigns);
}

export function createRunFilterPanel(options: RunFilterPanelOptions): HTMLElement {
  const root = document.createElement('div');
  root.dataset.role = 'run-filter-panel';

  const expandedGroups: readonly RunFilterGroupRole[] = options.expandedGroups ?? [];

  const campaignField =
    options.campaignGroup === undefined
      ? undefined
      : createCheckboxField(
          'campaign-filter',
          'Campaña',
          options.campaignGroup.options,
          options.campaignGroup.selectedValues,
          expandedGroups.includes('campaign-filter'),
        );

  const playerCountField = createCheckboxField(
    'player-count-filter',
    'Jugadores',
    PLAYER_COUNT_OPTIONS,
    options.filters.playerCounts.map(String),
    expandedGroups.includes('player-count-filter'),
  );
  const statusField = createCheckboxField(
    'status-filter',
    'Estado',
    STATUS_OPTIONS,
    options.filters.statuses,
    expandedGroups.includes('status-filter'),
  );
  const aspectField = createCheckboxField(
    'aspect-filter',
    'Aspecto',
    ASPECT_OPTIONS,
    options.filters.aspects,
    expandedGroups.includes('aspect-filter'),
  );

  const fields =
    campaignField === undefined
      ? [playerCountField, statusField, aspectField]
      : [campaignField, playerCountField, statusField, aspectField];

  root.append(...fields.map((field) => field.fieldset));

  for (const field of fields) {
    field.trigger.addEventListener('click', () => {
      const expanded = field.trigger.getAttribute('aria-expanded') !== 'true';
      field.trigger.setAttribute('aria-expanded', String(expanded));
      field.optionsContainer.dataset.expanded = String(expanded);
      options.onGroupExpandedChange?.(field.role, expanded);
    });
  }

  root.addEventListener('change', () => {
    const next: RunFilters = {
      playerCounts: checkedValuesOf(playerCountField.fieldset).map(Number),
      statuses: checkedValuesOf(statusField.fieldset).filter(isCampaignStatus),
      aspects: checkedValuesOf(aspectField.fieldset).filter(isHeroAspect),
    };

    for (const field of fields) {
      syncGroupSummary(
        field.trigger,
        field.legendText,
        field.options,
        checkedValuesOf(field.fieldset),
      );
    }

    notifyFilterChange(
      options.onChange,
      next,
      campaignField === undefined ? undefined : checkedValuesOf(campaignField.fieldset),
    );
  });

  return root;
}

function createFilterToggle(panelId: string, expanded: boolean): HTMLButtonElement {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.dataset.role = 'filter-toggle';
  toggle.dataset.action = 'toggle-filters';
  toggle.setAttribute('aria-controls', panelId);
  toggle.setAttribute('aria-expanded', String(expanded));
  toggle.textContent = 'Filtros';
  return toggle;
}

function syncFilterCount(
  toggle: HTMLButtonElement,
  filters: RunFilters,
  campaigns?: readonly string[],
): void {
  const count = countActiveRunFilters(filters) + (campaigns?.length ?? 0);
  const existingBadge = toggle.querySelector<HTMLElement>('[data-role="filter-count"]');

  if (count === 0) {
    existingBadge?.remove();
    toggle.removeAttribute('aria-label');
    return;
  }

  if (existingBadge === null) {
    const badge = document.createElement('span');
    badge.dataset.role = 'filter-count';
    badge.textContent = String(count);
    toggle.append(badge);
  } else {
    existingBadge.textContent = String(count);
  }

  toggle.setAttribute(
    'aria-label',
    count === 1 ? 'Filtros (1 activo)' : `Filtros (${count} activos)`,
  );
}

export function createRunFilterDisclosure(
  options: RunFilterDisclosureOptions,
): RunFilterDisclosure {
  disclosureCounter += 1;
  const panelId = `run-filter-panel-${disclosureCounter}`;
  let expanded = options.expanded === true;

  const toggle = createFilterToggle(panelId, expanded);
  syncFilterCount(toggle, options.filters, options.campaignGroup?.selectedValues);

  const panel = createRunFilterPanel({
    filters: options.filters,
    expandedGroups: options.expandedGroups,
    onGroupExpandedChange: options.onGroupExpandedChange,
    campaignGroup: options.campaignGroup,
    onChange: (next, campaigns) => {
      syncFilterCount(toggle, next, campaigns);
      notifyFilterChange(options.onChange, next, campaigns);
    },
  });
  panel.id = panelId;
  panel.dataset.expanded = String(expanded);

  toggle.addEventListener('click', () => {
    expanded = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    panel.dataset.expanded = String(expanded);
    options.onExpandedChange?.(expanded);
  });

  return { toggle, panel };
}
