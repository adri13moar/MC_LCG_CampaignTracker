import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from '../domain/campaign-catalog';
import { createCampaignSelectionScreen } from './campaign-selection-screen';
import type { CampaignSelectionDeps } from './campaign-selection-screen';

const LOAD_ERROR_MESSAGE = 'No se pudo cargar las campañas.';
const EMPTY_MESSAGE = 'No hay campañas disponibles.';
const RETRY_LABEL = 'Reintentar';

let mounted: HTMLElement | null = null;

function makeEntry(campaignId: string): CampaignCatalogEntry {
  return {
    campaignId,
    campaignSpanishName: `Test Campaign ${campaignId}`,
    coverUrl: `/campaigns/${campaignId}/cover.webp`,
  };
}

function createDeps(
  loadCatalog: () => Promise<CampaignCatalogEntry[]>,
): CampaignSelectionDeps {
  return {
    loadCatalog,
    onSelectCampaign: vi.fn<(campaignId: string) => void>(),
  };
}

function mount(element: HTMLElement): void {
  document.body.append(element);
  mounted = element;
}

function query(root: HTMLElement, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function queryAll(root: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = query(root, selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function textOf(element: HTMLElement): string {
  return element.textContent ?? '';
}

afterEach(() => {
  if (mounted !== null) {
    mounted.remove();
    mounted = null;
  }
});

describe('createCampaignSelectionScreen load states', () => {
  it('shows loading skeletons before the catalog resolves', async () => {
    let resolveLoad: (entries: CampaignCatalogEntry[]) => void = () => undefined;
    const pending = new Promise<CampaignCatalogEntry[]>((resolve) => {
      resolveLoad = resolve;
    });
    const loadCatalog = vi.fn<() => Promise<CampaignCatalogEntry[]>>(() => pending);
    const screen = createCampaignSelectionScreen(createDeps(loadCatalog));
    mount(screen.element);

    expect(screen.element.tagName).toBe('SECTION');
    expect(screen.element.dataset.state).toBe('loading');

    void screen.load();

    expect(screen.element.dataset.state).toBe('loading');
    const skeletons = queryAll(screen.element, '[data-role="campaign-skeleton"]');
    expect(skeletons.length).toBe(3);
    for (const skeleton of skeletons) {
      expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    }
    expect(query(screen.element, '[data-role="campaign-grid"]')).toBeNull();

    resolveLoad([makeEntry('001')]);
    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('ready');
    });
  });

  it('shows an empty state when no active campaigns are available', async () => {
    const loadCatalog = vi.fn<() => Promise<CampaignCatalogEntry[]>>().mockResolvedValue([]);
    const screen = createCampaignSelectionScreen(createDeps(loadCatalog));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('empty');
    const emptyState = required(screen.element, '[data-role="empty-state"]');
    expect(textOf(required(emptyState, 'p'))).toBe(EMPTY_MESSAGE);
    expect(textOf(emptyState)).toContain(EMPTY_MESSAGE);
    expect(query(screen.element, '[data-role="campaign-grid"]')).toBeNull();
  });

  it('shows and retries a catalog load error on the same screen', async () => {
    const loadCatalog = vi
      .fn<() => Promise<CampaignCatalogEntry[]>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([makeEntry('001')]);
    const screen = createCampaignSelectionScreen(createDeps(loadCatalog));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('error');
    const loadError = required(screen.element, '[data-role="load-error"]');
    expect(textOf(required(loadError, 'p'))).toBe(LOAD_ERROR_MESSAGE);
    const retry = required(loadError, '[data-action="retry"]');
    expect(retry).toBeInstanceOf(HTMLButtonElement);
    expect((retry as HTMLButtonElement).type).toBe('button');
    expect(textOf(retry)).toBe(RETRY_LABEL);

    retry.click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('ready');
    });
    expect(query(screen.element, '[data-role="campaign-grid"]')).not.toBeNull();
    expect(query(screen.element, '[data-role="load-error"]')).toBeNull();
    expect(loadCatalog).toHaveBeenCalledTimes(2);
  });
});

describe('createCampaignSelectionScreen campaign cards', () => {
  const SHUFFLED_IDS = ['010', '001', '002'] as const;

  it('renders active campaigns in load order with name and cover', async () => {
    const entries = SHUFFLED_IDS.map((campaignId) => ({
      ...makeEntry(campaignId),
      coverUrl: `/covers/${campaignId}-synthetic.webp`,
    }));
    const loadCatalog = vi.fn<() => Promise<CampaignCatalogEntry[]>>().mockResolvedValue(entries);
    const screen = createCampaignSelectionScreen(createDeps(loadCatalog));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');
    const grid = required(screen.element, '[data-role="campaign-grid"]');
    const cards = queryAll(grid, ':scope > [data-role="campaign-card"]');
    expect(cards).toHaveLength(entries.length);
    expect(cards.map((card) => card.dataset.role)).toEqual(
      entries.map(() => 'campaign-card'),
    );
    expect(cards.map((card) => card.dataset.campaignId)).toEqual([...SHUFFLED_IDS]);

    for (const [index, card] of cards.entries()) {
      const entry = entries[index];

      expect(card.tagName).toBe('BUTTON');
      expect(card).toBeInstanceOf(HTMLButtonElement);
      expect((card as HTMLButtonElement).type).toBe('button');
      expect(card.dataset.action).toBe('select-campaign');

      const cover = required(card, '[data-role="campaign-cover"]');
      expect(cover).toBeInstanceOf(HTMLImageElement);
      expect(cover.dataset.field).toBe('cover');
      expect(cover.getAttribute('src')).toBe(entry.coverUrl);
      expect(cover.getAttribute('alt')).toBe(entry.campaignSpanishName);

      const name = required(card, '[data-role="campaign-name"]');
      expect(name.tagName).toBe('SPAN');
      expect(name.dataset.field).toBe('campaign-name');
      expect(textOf(name)).toBe(entry.campaignSpanishName);

      expect(query(card, '[data-field="description"]')).toBeNull();
    }
  });

  it('omits empty and whitespace-only descriptions', async () => {
    const description = 'Descripción de prueba.';
    const entries: CampaignCatalogEntry[] = [
      { ...makeEntry('001'), description: '' },
      { ...makeEntry('002'), description: '   ' },
      { ...makeEntry('003'), description },
    ];
    const loadCatalog = vi.fn<() => Promise<CampaignCatalogEntry[]>>().mockResolvedValue(entries);
    const screen = createCampaignSelectionScreen(createDeps(loadCatalog));
    mount(screen.element);

    await screen.load();

    const grid = required(screen.element, '[data-role="campaign-grid"]');
    const cards = queryAll(grid, ':scope > [data-role="campaign-card"]');
    expect(cards).toHaveLength(entries.length);
    expect(cards.map((card) => card.dataset.campaignId)).toEqual(['001', '002', '003']);

    for (const card of cards.slice(0, 2)) {
      expect(query(card, '[data-field="description"]')).toBeNull();
      expect(query(card, '[data-role="campaign-description"]')).toBeNull();
    }

    const describedCard = cards[2];
    expect(query(describedCard, '[data-field="description"]')).not.toBeNull();
    const descriptionElement = required(describedCard, '[data-role="campaign-description"]');
    expect(descriptionElement.tagName).toBe('P');
    expect(descriptionElement.dataset.field).toBe('description');
    expect(textOf(descriptionElement)).toBe(description);
  });
});
