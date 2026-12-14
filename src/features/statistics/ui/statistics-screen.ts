import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { STATUS_LABELS } from '../../run-lifecycle/domain/run-labels';
import { buildStatistics } from '../domain/statistics';
import type {
  CampaignStatisticsRow,
  DistributionRow,
  RecentRunRow,
  Statistics,
  StatisticsSummary,
} from '../domain/statistics';

export interface StatisticsScreenDeps {
  readonly repository: RunRepository;
  readonly loadCatalog: () => Promise<CampaignCatalogEntry[]>;
  readonly onOpenCampaigns: () => void;
}

export interface StatisticsScreen {
  readonly element: HTMLElement;
  load(): Promise<void>;
}

interface MetricSpec {
  readonly metric: string;
  readonly label: string;
  readonly value: string;
}

interface TableSectionSpec {
  readonly heading: string;
  readonly hook: string;
  readonly tableRole: string;
  readonly headers: readonly string[];
  readonly rows: readonly HTMLTableRowElement[];
}

const HEADING_TEXT = 'Estadísticas';
const SKELETON_COUNT = 3;
const RETRY_LABEL = 'Reintentar';
const LOAD_ERROR_MESSAGE = 'No se pudieron cargar las estadísticas.';
const EMPTY_MESSAGE = 'Aún no hay partidas';
const OPEN_CAMPAIGNS_LABEL = 'Ir a Campañas';
const COMPLETION_RATE_PLACEHOLDER = '—';

const SUMMARY_HEADING = 'Resumen';
const CAMPAIGN_HEADERS = [
  'Campaña',
  'En curso',
  'Completadas',
  'Abandonadas',
  'Derrotadas',
  'Total',
] as const;
const PLAYER_COUNT_HEADERS = ['Jugadores', 'Partidas'] as const;
const HERO_HEADERS = ['Héroe', 'Partidas'] as const;
const ASPECT_HEADERS = ['Aspecto', 'Jugadores'] as const;
const DIFFICULTY_HEADERS = ['Dificultad', 'Partidas'] as const;
const RECENT_HEADERS = ['Campaña', 'Estado', 'Fecha de inicio'] as const;

function buildMetrics(summary: StatisticsSummary): readonly MetricSpec[] {
  return [
    { metric: 'total', label: 'Partidas totales', value: String(summary.total) },
    { metric: 'in-progress', label: 'En curso', value: String(summary.inProgress) },
    { metric: 'completed', label: 'Completadas', value: String(summary.completed) },
    { metric: 'abandoned', label: 'Abandonadas', value: String(summary.abandoned) },
    { metric: 'lost', label: 'Derrotadas', value: String(summary.lost) },
    {
      metric: 'campaigns-started',
      label: 'Campañas empezadas',
      value: String(summary.campaignsStarted),
    },
    {
      metric: 'campaigns-completed',
      label: 'Campañas completadas',
      value: String(summary.campaignsCompleted),
    },
    {
      metric: 'completion-rate',
      label: 'Tasa de finalización',
      value:
        summary.completionRate === null
          ? COMPLETION_RATE_PLACEHOLDER
          : `${summary.completionRate}%`,
    },
  ];
}

function createSectionHeading(text: string): HTMLHeadingElement {
  const heading = document.createElement('h2');
  heading.className = 'statistics__section-title';
  heading.textContent = text;
  return heading;
}

function createCell(value: string): HTMLTableCellElement {
  const cell = document.createElement('td');
  cell.textContent = value;
  return cell;
}

function createFieldCell(field: string, value: string): HTMLTableCellElement {
  const cell = createCell(value);
  cell.dataset.field = field;
  return cell;
}

function createCampaignRow(row: CampaignStatisticsRow): HTMLTableRowElement {
  const tableRow = document.createElement('tr');
  tableRow.append(
    createFieldCell('campaign-name', row.campaignName),
    createFieldCell('in-progress', String(row.inProgress)),
    createFieldCell('completed', String(row.completed)),
    createFieldCell('abandoned', String(row.abandoned)),
    createFieldCell('lost', String(row.lost)),
    createFieldCell('total', String(row.total)),
  );
  return tableRow;
}

function createDistributionRow<T extends string | number>(
  row: DistributionRow<T>,
): HTMLTableRowElement {
  const tableRow = document.createElement('tr');
  tableRow.append(createCell(row.label), createCell(String(row.count)));
  return tableRow;
}

function createRecentRow(row: RecentRunRow): HTMLTableRowElement {
  const tableRow = document.createElement('tr');
  tableRow.append(
    createFieldCell('campaign-name', row.campaignName),
    createFieldCell('status', STATUS_LABELS[row.status]),
    createFieldCell('start-date', row.startDate),
  );
  return tableRow;
}

function createSummarySection(summary: StatisticsSummary): HTMLElement {
  const section = document.createElement('section');
  section.className = 'statistics__section';

  const list = document.createElement('dl');
  list.className = 'statistics__summary';
  list.dataset.role = 'statistics-summary';

  buildMetrics(summary).forEach(({ metric, label, value }) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'statistics__metric';
    wrapper.dataset.metric = metric;

    const term = document.createElement('dt');
    term.className = 'statistics__metric-label';
    term.textContent = label;

    const description = document.createElement('dd');
    description.className = 'statistics__metric-value';
    description.textContent = value;

    wrapper.append(term, description);
    list.append(wrapper);
  });

  section.append(createSectionHeading(SUMMARY_HEADING), list);
  return section;
}

function createTableSection(spec: TableSectionSpec): HTMLElement {
  const section = document.createElement('section');
  section.className = 'statistics__section';
  section.dataset.role = spec.hook;

  const scroll = document.createElement('div');
  scroll.className = 'statistics__table-scroll';
  scroll.dataset.role = 'table-scroll';
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', spec.heading);

  const table = document.createElement('table');
  table.className = 'statistics__table';
  table.dataset.role = spec.tableRole;

  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  spec.headers.forEach((headerText) => {
    const header = document.createElement('th');
    header.scope = 'col';
    header.textContent = headerText;
    headRow.append(header);
  });
  head.append(headRow);

  const body = document.createElement('tbody');
  body.append(...spec.rows);

  table.append(head, body);
  scroll.append(table);
  section.append(createSectionHeading(spec.heading), scroll);
  return section;
}

function createActionButton(action: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

function createStatePanel(
  role: string,
  messageText: string,
  action: HTMLButtonElement,
): HTMLElement {
  const panel = document.createElement('div');
  panel.className = 'statistics__state';
  panel.dataset.role = role;

  const message = document.createElement('p');
  message.textContent = messageText;

  panel.append(message, action);
  return panel;
}

export function createStatisticsScreen(deps: StatisticsScreenDeps): StatisticsScreen {
  const element = document.createElement('section');
  element.className = 'statistics';
  element.dataset.role = 'statistics';

  const heading = document.createElement('h1');
  heading.className = 'statistics__title';
  heading.textContent = HEADING_TEXT;

  // The heading and this container survive every render; only its children change.
  const content = document.createElement('div');
  content.className = 'statistics__content';

  element.append(heading, content);

  // Every render starts from an empty container.
  function beginRender(nextState: string): void {
    element.dataset.state = nextState;
    content.replaceChildren();
  }

  function renderLoading(): void {
    beginRender('loading');

    for (let index = 0; index < SKELETON_COUNT; index += 1) {
      const skeleton = document.createElement('div');
      skeleton.className = 'statistics__skeleton';
      skeleton.dataset.role = 'statistics-skeleton';
      skeleton.setAttribute('aria-hidden', 'true');
      content.append(skeleton);
    }
  }

  function renderError(): void {
    beginRender('error');

    const retry = createActionButton('retry', RETRY_LABEL);
    retry.addEventListener('click', () => {
      void load();
    });

    content.append(createStatePanel('load-error', LOAD_ERROR_MESSAGE, retry));
  }

  function renderEmpty(): void {
    beginRender('empty');

    const openCampaigns = createActionButton('open-campaigns', OPEN_CAMPAIGNS_LABEL);
    openCampaigns.addEventListener('click', () => {
      deps.onOpenCampaigns();
    });

    content.append(createStatePanel('empty-state', EMPTY_MESSAGE, openCampaigns));
  }

  function renderReady(statistics: Statistics): void {
    beginRender('ready');

    content.append(
      createSummarySection(statistics.summary),
      createTableSection({
        heading: 'Por campaña',
        hook: 'statistics-campaigns',
        tableRole: 'campaign-table',
        headers: CAMPAIGN_HEADERS,
        rows: statistics.campaigns.map(createCampaignRow),
      }),
      createTableSection({
        heading: 'Jugadores',
        hook: 'statistics-players',
        tableRole: 'player-count-table',
        headers: PLAYER_COUNT_HEADERS,
        rows: statistics.playerCounts.map(createDistributionRow),
      }),
      createTableSection({
        heading: 'Héroes',
        hook: 'statistics-heroes',
        tableRole: 'hero-table',
        headers: HERO_HEADERS,
        rows: statistics.heroes.map(createDistributionRow),
      }),
      createTableSection({
        heading: 'Aspectos',
        hook: 'statistics-aspects',
        tableRole: 'aspect-table',
        headers: ASPECT_HEADERS,
        rows: statistics.aspects.map(createDistributionRow),
      }),
      createTableSection({
        heading: 'Dificultad',
        hook: 'statistics-difficulties',
        tableRole: 'difficulty-table',
        headers: DIFFICULTY_HEADERS,
        rows: statistics.difficulties.map(createDistributionRow),
      }),
      createTableSection({
        heading: 'Actividad reciente',
        hook: 'statistics-recent',
        tableRole: 'recent-table',
        headers: RECENT_HEADERS,
        rows: statistics.recentRuns.map(createRecentRow),
      }),
    );
  }

  async function load(): Promise<void> {
    renderLoading();

    try {
      const [runs, catalog] = await Promise.all([deps.repository.getAll(), deps.loadCatalog()]);

      if (runs.length === 0) {
        renderEmpty();
        return;
      }

      renderReady(buildStatistics(runs, catalog));
    } catch {
      renderError();
    }
  }

  renderLoading();

  return { element, load };
}
