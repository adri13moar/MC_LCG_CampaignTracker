import type { CampaignCatalogEntry } from '../domain/campaign-catalog';

export interface CampaignSelectionDeps {
  loadCatalog: () => Promise<CampaignCatalogEntry[]>;
  onSelectCampaign: (campaignId: string) => void;
}

export interface CampaignSelectionScreen {
  element: HTMLElement;
  load(): Promise<void>;
}

const SKELETON_COUNT = 3;
const LOAD_ERROR_MESSAGE = 'No se pudo cargar las campañas.';
const EMPTY_MESSAGE = 'No hay campañas disponibles.';
const RETRY_LABEL = 'Reintentar';

export function createCampaignSelectionScreen(
  deps: CampaignSelectionDeps,
): CampaignSelectionScreen {
  const element = document.createElement('section');

  function renderLoading(): void {
    element.dataset.state = 'loading';
    element.replaceChildren();

    for (let index = 0; index < SKELETON_COUNT; index += 1) {
      const skeleton = document.createElement('div');
      skeleton.dataset.role = 'campaign-skeleton';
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

    container.append(message);
    element.append(container);
  }

  function renderReady(): void {
    element.dataset.state = 'ready';
    element.replaceChildren();

    const grid = document.createElement('div');
    grid.dataset.role = 'campaign-grid';

    element.append(grid);
  }

  async function load(): Promise<void> {
    renderLoading();

    let entries: CampaignCatalogEntry[];
    try {
      entries = await deps.loadCatalog();
    } catch {
      renderError();
      return;
    }

    if (entries.length === 0) {
      renderEmpty();
      return;
    }

    renderReady();
  }

  renderLoading();

  return { element, load };
}
