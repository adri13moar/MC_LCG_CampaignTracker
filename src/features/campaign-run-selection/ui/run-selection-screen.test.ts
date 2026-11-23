import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { NEW_RUN_ID, TODAY } from '../../run-lifecycle/domain/test-fixtures';
import { SELECTION_CAMPAIGN_ID } from '../domain/test-fixtures';
import { createRunSelectionScreen } from './run-selection-screen';
import type { RunSelectionDeps } from './run-selection-screen';

let mounted: HTMLElement | null = null;

function createDeps(repository: RunRepository): RunSelectionDeps {
  return {
    campaignId: SELECTION_CAMPAIGN_ID,
    repository,
    today: TODAY,
    newRunId: NEW_RUN_ID,
    onCreateRun: vi.fn<(campaignId: string) => void>(),
    onEnterRun: vi.fn<(run: CampaignRun) => void>(),
    confirm: vi.fn<(message: string) => boolean>(() => true),
    notify: vi.fn<(message: string) => void>(),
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

describe('createRunSelectionScreen load states', () => {
  it('starts in the loading state with skeleton placeholders before load', () => {
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository()));
    mount(screen.element);

    expect(screen.element.dataset.state).toBe('loading');
    expect(queryAll(screen.element, '[data-role="run-skeleton"]').length).toBeGreaterThan(0);
  });

  it('shows the empty-state invitation and the new-run button after loading no runs', async () => {
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository()));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('empty');
    expect(textOf(required(screen.element, '[data-role="empty-state"]'))).toContain(
      'Aún no hay partidas',
    );
    expect(textOf(required(screen.element, '[data-action="new-run"]'))).toContain('Nueva partida');
  });

  it('recovers from a load failure through the retry button', async () => {
    const repository = new InMemoryRunRepository();
    const getAll = vi.spyOn(repository, 'getAll');
    getAll.mockRejectedValueOnce(new Error('storage unavailable'));
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('error');
    expect(textOf(required(screen.element, '[data-role="load-error"]'))).toContain(
      'No se pudo cargar las partidas.',
    );
    const retry = required(screen.element, '[data-action="retry"]');
    expect(textOf(retry)).toContain('Reintentar');

    const callsAfterFailure = getAll.mock.calls.length;
    expect(callsAfterFailure).toBeGreaterThan(0);

    retry.click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('empty');
    });
    expect(getAll.mock.calls.length).toBeGreaterThan(callsAfterFailure);
  });
});
