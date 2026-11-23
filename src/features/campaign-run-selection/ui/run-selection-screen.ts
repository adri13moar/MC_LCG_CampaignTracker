import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { listRunsByCampaignId } from '../data/campaign-run-list-repository';
import { buildRunListEntries, sortRunListEntries } from '../domain/run-list';
import type { RunListEntry } from '../domain/run-list';

export interface RunSelectionDeps {
  campaignId: string;
  repository: RunRepository;
  today: string;
  newRunId: string;
  onCreateRun: (campaignId: string) => void;
  onEnterRun: (run: CampaignRun) => void;
  confirm: (message: string) => boolean;
  notify: (message: string) => void;
}

export interface RunSelectionScreen {
  element: HTMLElement;
  load(): Promise<void>;
}

const SKELETON_COUNT = 3;
const LOAD_ERROR_MESSAGE = 'No se pudo cargar las partidas.';
const RETRY_LABEL = 'Reintentar';
const EMPTY_MESSAGE = 'Aún no hay partidas';
const NEW_RUN_LABEL = 'Nueva partida';

export function createRunSelectionScreen(deps: RunSelectionDeps): RunSelectionScreen {
  const element = document.createElement('section');
  const state = {
    runs: [] as CampaignRun[],
    entries: [] as RunListEntry[],
  };

  function renderLoading(): void {
    element.dataset.state = 'loading';
    element.replaceChildren();

    for (let index = 0; index < SKELETON_COUNT; index += 1) {
      const skeleton = document.createElement('div');
      skeleton.dataset.role = 'run-skeleton';
      skeleton.setAttribute('aria-hidden', 'true');
      element.append(skeleton);
    }
  }

  function renderError(): void {
    element.dataset.state = 'error';
    element.replaceChildren();

    const container = document.createElement('div');
    container.dataset.role = 'load-error';

    const message = document.createElement('p');
    message.textContent = LOAD_ERROR_MESSAGE;

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.dataset.action = 'retry';
    retry.textContent = RETRY_LABEL;
    retry.addEventListener('click', () => {
      void load();
    });

    container.append(message, retry);
    element.append(container);
  }

  function renderEmpty(): void {
    element.dataset.state = 'empty';
    element.replaceChildren();

    const container = document.createElement('div');
    container.dataset.role = 'empty-state';

    const message = document.createElement('p');
    message.textContent = EMPTY_MESSAGE;

    const newRunButton = document.createElement('button');
    newRunButton.type = 'button';
    newRunButton.dataset.action = 'new-run';
    newRunButton.textContent = NEW_RUN_LABEL;

    container.append(message, newRunButton);
    element.append(container);
  }

  function renderReady(): void {
    element.dataset.state = 'ready';
    element.replaceChildren();

    const list = document.createElement('ul');
    list.dataset.role = 'run-list';
    element.append(list);
  }

  async function load(): Promise<void> {
    renderLoading();

    try {
      const runs = await listRunsByCampaignId(deps.repository, deps.campaignId);
      state.runs = runs;
      state.entries = sortRunListEntries(
        buildRunListEntries(runs, deps.campaignId),
        'startDate',
        'desc',
      );
    } catch {
      renderError();
      return;
    }

    if (state.entries.length === 0) {
      renderEmpty();
      return;
    }

    renderReady();
  }

  renderLoading();

  return { element, load };
}
