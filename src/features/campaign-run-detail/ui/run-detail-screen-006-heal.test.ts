import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, Difficulty, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';

const TODAY = '2026-12-09';
const RUN_ID = '006-DEV-HEAL-001';
const EXPLANATION_ACCELERATION =
  'Coloca 1 ficha de aceleración en el esquema principal para curar al héroe hasta sus puntos de vida impresos.';
const EXPLANATION_FACEDOWN =
  'Recibe 1 carta de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.';
const RESULT_ACCELERATION = 'Ficha de aceleración colocada: puntos de vida restaurados a 10.';
const RESULT_FACEDOWN = 'Carta de encuentro boca abajo: puntos de vida restaurados a 10.';

const HEROES = [
  { heroeId: 'SMPP', heroeName: 'Spiderman (Peter Parker)' },
  { heroeId: 'IRMN', heroeName: 'Iron Man' },
] as const;

type ActiveScenario = 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5';

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  activeScenario?: ActiveScenario;
  scenarios?: CampaignRun['scenarios'];
  hpByPlayer?: Record<number, number>;
  playerCount?: number;
}

function players(
  count: number,
  difficulty: Difficulty,
  hpByPlayer: Record<number, number>,
): PlayerData[] {
  return Array.from({ length: count }, (_, index) => {
    const playerNumber = index + 1;
    const hero = HEROES[index % HEROES.length];
    const shared = {
      playerName: `Jugador ${playerNumber}`,
      heroeId: hero.heroeId,
      heroeName: hero.heroeName,
    };
    return {
      playerNumber,
      ...(difficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp: hpByPlayer[playerNumber] ?? 5 })
        : makeValidNormalPlayer(shared)),
    };
  });
}

function run006(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    activeScenario = 'scenario2',
    scenarios,
    hpByPlayer = { 1: 5, 2: 4 },
    playerCount = 2,
  } = options;
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '006',
    status,
    endDate: status === 'IN_PROGRESS' ? null : TODAY,
    playerCount,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players: players(playerCount, campaignDifficulty, hpByPlayer),
    scenarios: scenarios ?? {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: activeScenario === 'scenario2' ? 'CURRENT' : 'PENDING' },
      scenario3: { status: activeScenario === 'scenario3' ? 'CURRENT' : 'PENDING' },
      scenario4: { status: activeScenario === 'scenario4' ? 'CURRENT' : 'PENDING' },
      scenario5: { status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING' },
    },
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
) {
  const deps: RunDetailDeps = {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Próxima Evolución',
    tabSync: createTabSync(),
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

function currentHpText(element: HTMLElement, playerNumber: number): string {
  return (
    required(
      element,
      `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="current-hp"]`,
    ).textContent ?? ''
  );
}

afterEach(() => {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('campaign 006 run detail Expert heal integration', () => {
  it('renders an enabled Curar control, confirms through the shared dialog and persists one heal', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run006();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const button = healButton(element, 1);
    expect(button.isConnected).toBe(true);
    expect(button.textContent).toBe('Curar');
    expect(button.disabled).toBe(false);
    expect(healButton(element, 2).disabled).toBe(false);
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    button.click();
    const dialog = required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain(EXPLANATION_ACCELERATION);
    expect(required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').textContent).toBe(
      'Cancelar',
    );
    expect(required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').textContent).toBe(
      'Curar',
    );
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      const saved = await repository.get(RUN_ID);
      expect(saved?.players[0].currentHp).toBe(10);
      expect(saved?.scenarios.scenario2.healedPlayers).toEqual([1]);
    });
    expect(put).toHaveBeenCalledOnce();
    const saved = await repository.get(RUN_ID);
    expect(saved?.players[1].currentHp).toBe(4);

    await vi.waitFor(() => {
      expect(currentHpText(element, 1)).toBe('HP actual: 10');
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_ACCELERATION);
    });

    expect(currentHpText(element, 2)).toBe('HP actual: 4');
    expect(healButton(element, 1).disabled).toBe(true);
    expect(healButton(element, 2).disabled).toBe(false);
    expect(random).not.toHaveBeenCalled();
  });

  it.each([
    {
      activeScenario: 'scenario3',
      explanation: EXPLANATION_FACEDOWN,
      resultText: RESULT_FACEDOWN,
    },
    {
      activeScenario: 'scenario4',
      explanation: EXPLANATION_ACCELERATION,
      resultText: RESULT_ACCELERATION,
    },
    {
      activeScenario: 'scenario5',
      explanation: EXPLANATION_FACEDOWN,
      resultText: RESULT_FACEDOWN,
    },
  ] as const)(
    'uses the scenario $activeScenario explanation and result copy when it is current',
    async ({ activeScenario, explanation, resultText }) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run006({ activeScenario });
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      const button = healButton(element, 1);
      expect(button.disabled).toBe(false);
      button.click();

      const dialog = required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
      expect(dialog.textContent).toContain(explanation);
      expect(dialog.textContent).not.toContain(
        explanation === EXPLANATION_FACEDOWN
          ? EXPLANATION_ACCELERATION
          : EXPLANATION_FACEDOWN,
      );

      required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

      await vi.waitFor(async () => {
        const saved = await repository.get(RUN_ID);
        expect(saved?.players[0].currentHp).toBe(10);
        expect(saved?.scenarios[activeScenario].healedPlayers).toEqual([1]);
      });
      expect(put).toHaveBeenCalledOnce();
      const saved = await repository.get(RUN_ID);
      for (const key of ['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const) {
        if (key === activeScenario) continue;
        expect(saved?.scenarios[key].healedPlayers).toBeUndefined();
      }

      await vi.waitFor(() => {
        expect(currentHpText(element, 1)).toBe('HP actual: 10');
        expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(resultText);
      });
      expect(random).not.toHaveBeenCalled();
    },
  );

  it.each(['cancel', 'escape'] as const)(
    'closes the heal dialog on %s without persisting or healing',
    async (trigger) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run006();
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      healButton(element, 1).click();
      const dialog = required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
      if (trigger === 'cancel') {
        required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      } else {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }

      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0].currentHp).toBe(5);
      expect(stored?.scenarios.scenario2.healedPlayers).toBeUndefined();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it.each([
    {
      name: 'already healed',
      createRun: () =>
        run006({
          scenarios: {
            scenario1: { status: 'SUCCESSFUL' },
            scenario2: { status: 'CURRENT', healedPlayers: [1] },
            scenario3: { status: 'PENDING' },
            scenario4: { status: 'PENDING' },
            scenario5: { status: 'PENDING' },
          },
        }),
    },
    {
      name: 'at full HP',
      createRun: () => run006({ hpByPlayer: { 1: 10, 2: 4 } }),
    },
  ])(
    'keeps Curar disabled for a player who is $name while other eligible players stay enabled',
    async ({ createRun }) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = createRun();
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      const button = healButton(element, 1);
      expect(button.isConnected).toBe(true);
      expect(button.disabled).toBe(true);
      expect(healButton(element, 2).disabled).toBe(false);
      button.click();
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('renders no Expert heal panel for a Normal run', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run006({ campaignDifficulty: 'NORMAL' });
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
      const run = run006({ status });
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      const button = healButton(element, 1);
      expect(button.isConnected).toBe(true);
      expect(button.textContent).toBe('Curar');
      expect(button.disabled).toBe(true);
      button.click();
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
    },
  );
});
