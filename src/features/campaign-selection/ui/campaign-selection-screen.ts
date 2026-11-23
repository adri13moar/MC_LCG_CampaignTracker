import { normalizeCampaignDescription } from '../domain/campaign-catalog';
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

  function createCampaignCard(entry: CampaignCatalogEntry): HTMLButtonElement {
    const card = document.createElement('button');
    card.type = 'button';
    card.dataset.role = 'campaign-card';
    card.dataset.action = 'select-campaign';
    card.dataset.campaignId = entry.campaignId;
    card.addEventListener('click', () => {
      deps.onSelectCampaign(entry.campaignId);
    });

    const cover = document.createElement('img');
    cover.dataset.role = 'campaign-cover';
    cover.dataset.field = 'cover';
    cover.setAttribute('src', entry.coverUrl);
    cover.setAttribute('alt', entry.campaignSpanishName);
    cover.addEventListener(
      'error',
      () => {
        const placeholder = document.createElement('span');
        placeholder.dataset.role = 'campaign-cover-placeholder';
        placeholder.dataset.field = 'cover-placeholder';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.textContent = entry.campaignSpanishName;
        cover.replaceWith(placeholder);
      },
      { once: true },
    );

    const name = document.createElement('span');
    name.dataset.role = 'campaign-name';
    name.dataset.field = 'campaign-name';
    name.textContent = entry.campaignSpanishName;

    card.append(cover, name);

    const description = normalizeCampaignDescription(entry.description);
    if (description !== undefined) {
      const descriptionElement = document.createElement('p');
      descriptionElement.dataset.role = 'campaign-description';
      descriptionElement.dataset.field = 'description';
      descriptionElement.textContent = description;
      card.append(descriptionElement);
    }

    return card;
  }

  function renderReady(entries: readonly CampaignCatalogEntry[]): void {
    element.dataset.state = 'ready';
    element.replaceChildren();

    const grid = document.createElement('div');
    grid.dataset.role = 'campaign-grid';

    for (const entry of entries) {
      grid.append(createCampaignCard(entry));
    }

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

    renderReady(entries);
  }

  renderLoading();

  return { element, load };
}
