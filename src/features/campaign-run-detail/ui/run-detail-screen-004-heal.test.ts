import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun, Difficulty, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';

const TODAY = '2026-12-09';
const RUN_ID = '004-HEAL-TEST';
const PRINTED_HP = 10;
const DEFAULT_ASPECTS = ['LEADERSHIP'] as const;

const SCENARIO_COPY = {
  scenario2: {
    explanation:
      'Recibe 1 carta de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
    result: '1 carta de encuentro boca abajo: puntos de vida restaurados a 10.',
  },
  scenario3: {
    explanation:
      'Recibe 2 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
    result: '2 cartas de encuentro boca abajo: puntos de vida restaurados a 10.',
  },
  scenario4: {
    explanation:
      'Recibe 2 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
    result: '2 cartas de encuentro boca abajo: puntos de vida restaurados a 10.',
  },
  scenario5: {
    explanation:
      'Recibe 3 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
    result: '3 cartas de encuentro boca abajo: puntos de vida restaurados a 10.',
  },
} as const;

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & {
  scenarios?: CampaignRun['scenarios'];
};

function players(
  count: number,
  difficulty: Difficulty = 'NORMAL',
  currentHp = PRINTED_HP,
): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...(difficulty === 'EXPERT'
      ? makeValidExpertPlayer({ playerName: `Jugador ${index + 1}`, currentHp })
      : makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` })),
    aspects: [...DEFAULT_ASPECTS],
  }));
}

function expertRun004(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '004',
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    playerCount: 1,
    players: players(1, 'EXPERT', 5),
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function createTabSync(): TabSync & { listener: () => void } {
  let registered: (() => void) | undefined;
  return {
    listener: () => registered?.(),
    publish: vi.fn(),
    subscribe(next: () => void): () => void {
      registered = next;
      return () => {
        registered = undefined;
      };
    },
    close: vi.fn(),
  };
}

async function mountRun(
  run: CampaignRun,
  repository: RunRepository = new InMemoryRunRepository([run]),
  overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {},
) {
  const deps: RunDetailDeps = {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Motivos Siniestros',
    tabSync: createTabSync(),
    ...overrides,
  };
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  await screen.load();
  return { deps, element: screen.element, repository, screen };
}

function required<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function healButton(element: HTMLElement, playerNumber = 1): HTMLButtonElement {
  return required<HTMLButtonElement>(
    element,
    `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="expert-heal-panel"] [data-action="heal"]`,
  );
}

function currentHpText(element: HTMLElement, playerNumber = 1): string {
  return (
    required(
      element,
      `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="current-hp"]`,
    ).textContent ?? ''
  );
}

function requireHealDialog(): HTMLDialogElement {
  const dialog = document.querySelector<HTMLDialogElement>('[data-role="heal-dialog"]');
  if (dialog === null) throw new Error('Expected the heal dialog to be open');
  return dialog;
}

function openHealDialog(element: HTMLElement, playerNumber = 1): HTMLDialogElement {
  healButton(element, playerNumber).click();
  return requireHealDialog();
}

afterEach(() => {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('campaign 004 run detail Expert heal integration', () => {
  it('renders an enabled Curar control, confirms through the shared dialog and persists one heal', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = expertRun004();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const button = healButton(element);
    expect(button.isConnected).toBe(true);
    expect(button.textContent).toBe('Curar');
    expect(button.disabled).toBe(false);
    expect(currentHpText(element)).toBe('HP actual: 5');
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    button.click();
    const dialog = requireHealDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(required(dialog, '#heal-dialog-title').textContent).toBe('Curar');
    expect(dialog.querySelector('p')?.textContent).toBe(SCENARIO_COPY.scenario2.explanation);
    expect(
      required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').textContent,
    ).toBe('Cancelar');
    expect(
      required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').textContent,
    ).toBe('Curar');
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      const saved = await repository.get(RUN_ID);
      expect(saved?.players[0].currentHp).toBe(PRINTED_HP);
      expect(saved?.scenarios.scenario2.healedPlayers).toEqual([1]);
    });
    expect(put).toHaveBeenCalledOnce();
    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].currentHp).toBe(PRINTED_HP);
    expect(stored?.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(stored?.scenarios.scenario1.healedPlayers).toBeUndefined();
    expect(stored?.scenarios.scenario3.healedPlayers).toBeUndefined();
    expect(stored?.status).toBe('IN_PROGRESS');

    await vi.waitFor(() => {
      expect(currentHpText(element)).toBe('HP actual: 10');
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        SCENARIO_COPY.scenario2.result,
      );
      expect(healButton(element).disabled).toBe(true);
    });
    expect(dialog.querySelector('[data-action="confirm-heal"]')).toBeNull();
    expect(dialog.querySelector('[data-action="cancel-heal"]')).toBeNull();
    expect(
      required<HTMLButtonElement>(dialog, '[data-action="close-heal"]').textContent,
    ).toBe('Cerrar');
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['cancel', 'escape'] as const)(
    'closes the heal dialog on %s without persisting or healing',
    async (trigger) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = expertRun004();
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      const button = healButton(element);
      expect(button.disabled).toBe(false);
      button.click();
      const dialog = requireHealDialog();
      if (trigger === 'cancel') {
        required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      } else {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }

      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
      expect(await repository.get(RUN_ID)).toEqual(run);
      expect(currentHpText(element)).toBe('HP actual: 5');
    },
  );

  it('renders no Expert heal panel for a Normal run', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = expertRun004({
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      players: players(1, 'NORMAL'),
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
    expect(element.querySelector('[data-action="heal"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['COMPLETED', 'ABANDONED', 'LOST'] as const)(
    'renders the Curar control visible and disabled for a %s run',
    async (status) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = expertRun004({ status, endDate: TODAY });
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      const button = healButton(element);
      expect(button.isConnected).toBe(true);
      expect(button.textContent).toBe('Curar');
      expect(button.disabled).toBe(true);
      button.click();
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['scenario2', SCENARIO_COPY.scenario2],
    ['scenario3', SCENARIO_COPY.scenario3],
    ['scenario4', SCENARIO_COPY.scenario4],
    ['scenario5', SCENARIO_COPY.scenario5],
  ] as const)(
    'shows the %s explanation and result copy and persists healedPlayers',
    async (activeScenario, copy) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const scenarios: CampaignRun['scenarios'] = {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: activeScenario === 'scenario2' ? 'CURRENT' : 'PENDING' },
        scenario3: { status: activeScenario === 'scenario3' ? 'CURRENT' : 'PENDING' },
        scenario4: { status: activeScenario === 'scenario4' ? 'CURRENT' : 'PENDING' },
        scenario5: { status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING' },
      };
      const run = expertRun004({ scenarios });
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      const dialog = openHealDialog(element);
      expect(dialog.querySelector('p')?.textContent).toBe(copy.explanation);
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();

      required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

      await vi.waitFor(async () => {
        const saved = await repository.get(RUN_ID);
        expect(saved?.players[0].currentHp).toBe(PRINTED_HP);
        expect(saved?.scenarios[activeScenario].healedPlayers).toEqual([1]);
      });
      expect(put).toHaveBeenCalledOnce();
      await vi.waitFor(() => {
        expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(copy.result);
        expect(currentHpText(element)).toBe('HP actual: 10');
      });
      expect(random).not.toHaveBeenCalled();
    },
  );
});
