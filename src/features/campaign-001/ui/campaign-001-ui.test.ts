import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type {
  CampaignRun,
  PlayerData,
  ScenarioEntry,
  ScenarioStatus,
} from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from '../../campaign-run-detail/ui/run-detail-screen';
import type { RunDetailDeps } from '../../campaign-run-detail/ui/run-detail-screen';
import { openDraft } from '../domain/upgrades';
import {
  cancelSuccessDialog,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from '../../campaign-run-detail/ui/scenario-success-test-helpers';

const RUN_ID = '001-SMPP-LEADERSHIP-001';
const TODAY = '2026-11-23';
const ALLY_HELD_MESSAGE = 'Este aliado ya está seleccionado por otro jugador';
let mounted: HTMLElement | null = null;

function scenarioMap(
  current: string,
  overrides: Record<string, Partial<ScenarioEntry>> = {},
): Record<string, ScenarioEntry> {
  const keys = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'];
  return Object.fromEntries(
    keys.map((key) => {
      const index = keys.indexOf(key);
      const currentIndex = keys.indexOf(current);
      const status: ScenarioStatus = index < currentIndex ? 'SUCCESSFUL' : index === currentIndex ? 'CURRENT' : 'PENDING';
      return [key, { status, ...overrides[key] }];
    }),
  );
}

function expertRun(current = 'scenario2', overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    playerCount: 2,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [1, 2].map((playerNumber) => ({
      playerNumber,
      ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp: 6 }),
    })),
    scenarios: scenarioMap(current),
    ...overrides,
  }) as CampaignRun;
}

type ExpertPlayerOverrides = Partial<Omit<PlayerData, 'playerNumber'>>;

function expertPlayer(playerNumber: number, overrides: ExpertPlayerOverrides = {}): PlayerData {
  return {
    playerNumber,
    ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp: 6, ...overrides }),
  };
}

function expertPlayers(overrides: ExpertPlayerOverrides = {}): CampaignRun['players'] {
  return [1, 2].map((playerNumber) => expertPlayer(playerNumber, overrides));
}

function tabSync(): TabSync {
  return { subscribe: () => () => undefined, publish: vi.fn(), close: vi.fn() };
}

function controllableTabSync(): { sync: TabSync; trigger: () => void } {
  const listeners = new Set<() => void>();
  return {
    sync: {
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      publish: vi.fn(),
      close: vi.fn(),
    },
    trigger: () => {
      for (const listener of [...listeners]) listener();
    },
  };
}

async function mountScreen(
  run: CampaignRun,
  repository = new InMemoryRunRepository([run]),
  sync: TabSync = tabSync(),
): Promise<{ element: HTMLElement; repository: InMemoryRunRepository; notify: ReturnType<typeof vi.fn> }> {
  const notify = vi.fn();
  const deps: RunDetailDeps = {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify,
    confirm: vi.fn(() => true),
    tabSync: sync,
    campaignName: 'La Tiranía de Cráneo Rojo',
  };
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  mounted = screen.element;
  await screen.load();
  return { element: screen.element, repository, notify };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function healButtonForCard(card: ParentNode): HTMLButtonElement {
  expect(card.querySelectorAll('[data-role="expert-heal-panel"]')).toHaveLength(1);
  expect(card.querySelectorAll('[data-action="heal"]')).toHaveLength(1);
  expect(card.querySelector('[data-role="obligation-panel"] [data-action="heal"]')).toBeNull();
  const panel = required(card, '[data-role="expert-heal-panel"]');
  return required<HTMLButtonElement>(panel, '[data-action="heal"]');
}

function healButton(root: ParentNode, playerNumber = 1): HTMLButtonElement {
  return healButtonForCard(
    required(root, `[data-role="player-card"][data-player="${playerNumber}"]`),
  );
}

function requiredHealDialog(): HTMLDialogElement {
  return required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
}

function removeHealDialogs(): void {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
}

class FailingRepository extends InMemoryRunRepository {
  override put(): Promise<void> {
    return Promise.reject(new Error('storage full'));
  }
}

function setCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setSelectValue(select: HTMLSelectElement, value: string): void {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  removeSuccessDialog();
  removeHealDialogs();
  vi.restoreAllMocks();
});

describe('campaign 001 detail controls', () => {
  it('renders upgrade and obligation controls while keeping rescued allies out of the player panel', async () => {
    const run = expertRun('scenario2', {
      players: [1, 2].map((playerNumber) => ({
        playerNumber,
        ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp: 6 }),
        techUpgrade: 'LASER_CANNON' as const,
        basicUpgrade: { type: 'ATTACK' as const, tier: 'BASIC' as const },
        rescuedAlly: ['ELEKTRA' as const],
      })),
      scenarios: {
        ...scenarioMap('scenario3'),
        scenario2: { status: 'SUCCESSFUL' as const },
      },
    } as Partial<CampaignRun>);
    const { element } = await mountScreen(run);

    const firstPlayer = required(element, '[data-role="player-card"][data-player="1"]');
    expect(required(firstPlayer, '[data-field="tech-upgrade"]').textContent).toBe('Cañón láser');
    expect(required(firstPlayer, '[data-field="basic-upgrade"]').textContent).toContain('Mejora básica de Ataque');
    const heal = healButtonForCard(firstPlayer);
    expect(heal.textContent).toBe('Curar');
    expect(heal.disabled).toBe(false);
    expect(firstPlayer.querySelector('[data-action="add-obligation"]')).toBeNull();
    expect(firstPlayer.querySelector('[data-role="obligation-popup"]')).toBeNull();
    expect(firstPlayer.querySelector('[data-role="rescued-ally"]')).toBeNull();
    expect(element.querySelector('[data-role="rescued-ally-checkbox"]')).toBeNull();
  });

  it('shows No disponible placeholders for a legacy run without writing on load', async () => {
    const repository = new InMemoryRunRepository([expertRun('scenario2')]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(expertRun('scenario2'), repository);

    const firstPlayer = required(element, '[data-role="player-card"][data-player="1"]');
    expect(required(firstPlayer, '[data-field="tech-upgrade"]').textContent).toBe('No disponible');
    expect(required(firstPlayer, '[data-field="basic-upgrade"]').textContent).toBe('No disponible');
    expect(firstPlayer.querySelector('[data-role="rescued-ally"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
  });

  it('explains an ally already held by another player inside the Scenario 3 modal', async () => {
    const run = expertRun('scenario3');
    run.players[0].rescuedAlly = ['WHITE_TIGER'];
    const { element } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario3');
    expect(dialog.textContent).toContain('Superado — Supervisor');

    const held = [...dialog.querySelectorAll<HTMLInputElement>('[data-role="rescued-ally-checkbox"]')].filter(
      (input) => input.getAttribute('aria-label') === 'Tigre Blanco',
    );
    expect(held).toHaveLength(2);
    const blocked = held.find((input) => input.disabled);
    expect(blocked).toBeDefined();
    expect(blocked?.title).toBe(ALLY_HELD_MESSAGE);
    expect(
      blocked?.closest('[data-role="rescued-ally"]')?.textContent,
    ).toContain(ALLY_HELD_MESSAGE);

    const warning = required(dialog, '[data-role="ally-count-warning"]');
    expect(warning.textContent).toContain(
      'El número de aliados rescatados no coincide con la lista.',
    );
  });

  it('assigns rescued allies in the Scenario 3 modal and summarizes them after success', async () => {
    const run = expertRun('scenario3');
    const { element, repository } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario3');
    const count = required<HTMLInputElement>(dialog, '[data-role="rescued-allies-count"]');
    setInputValue(count, '1');

    const playerOne = required(dialog, '[data-role="rescued-ally"][data-player="1"]');
    const elektra = required<HTMLInputElement>(
      playerOne,
      '[data-role="rescued-ally-checkbox"][data-ally="ELEKTRA"]',
    );
    setCheckbox(elektra, true);

    expect(dialog.querySelector('[data-role="ally-count-warning"]')).toBeNull();
    expect((await repository.get(RUN_ID))?.players[0].rescuedAlly).toBeUndefined();

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario3.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario3.rescuedAlliesCount).toBe(1);
      expect(stored?.players[0].rescuedAlly).toEqual(['ELEKTRA']);
    });

    await vi.waitFor(() => {
      const summary = required(
        element,
        '[data-role="scenario-row"][data-scenario="scenario3"] [data-role="scenario-options-summary"]',
      );
      expect(summary.textContent).toContain('Total de aliados rescatados: 1');
      expect(summary.textContent).toContain('Spider-Man');
      expect(summary.textContent).toContain('Elektra');
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
    });
  });

  it('shows the Expert obligation panel with an enabled Curar button, assigned labels and no limit message', async () => {
    const run = expertRun('scenario2', {
      players: expertPlayers({ currentHp: 6, obligations: ['ZOLA_ALGORITHM', 'MARTIAL_LAW'] }),
    });
    const { element } = await mountScreen(run);

    const card = required(element, '[data-role="player-card"][data-player="1"]');
    const panel = required(card, '[data-role="obligation-panel"]');
    expect(panel.querySelector('[data-action="heal"]')).toBeNull();
    const heal = healButtonForCard(card);
    expect(heal.textContent).toBe('Curar');
    expect(heal.disabled).toBe(false);
    expect(
      Array.from(panel.querySelectorAll('[data-field="obligation"]')).map(
        (fieldElement) => fieldElement.textContent,
      ),
    ).toEqual(['Algoritmo de Zola', 'Ley marcial']);
    expect(panel.querySelector('[data-field="obligation-limit"]')).toBeNull();
  });

  it('renders exactly one shared expert heal panel and Curar button per Expert player entry outside the obligation panel', async () => {
    const run = expertRun('scenario2');
    const { element } = await mountScreen(run);

    for (const playerNumber of [1, 2]) {
      const card = required(element, `[data-role="player-card"][data-player="${playerNumber}"]`);
      expect(card.querySelectorAll('[data-role="expert-heal-panel"]')).toHaveLength(1);
      expect(card.querySelectorAll('[data-action="heal"]')).toHaveLength(1);
      const panel = required(card, '[data-role="expert-heal-panel"]');
      const heal = required<HTMLButtonElement>(panel, '[data-action="heal"]');
      expect(heal.textContent).toBe('Curar');
      expect(heal.disabled).toBe(false);
      const obligationPanel = required(card, '[data-role="obligation-panel"]');
      expect(obligationPanel.querySelector('[data-action="heal"]')).toBeNull();
    }
  });

  it('keeps Curar present and disabled while Scenario 1 is not successful', async () => {
    const current = await mountScreen(expertRun('scenario1'));
    const currentHeal = healButton(current.element);
    expect(currentHeal.textContent).toBe('Curar');
    expect(currentHeal.disabled).toBe(true);

    mounted?.remove();
    const pendingRun = expertRun('scenario2', {
      scenarios: {
        ...scenarioMap('scenario2'),
        scenario1: { status: 'PENDING' },
      },
    });
    const pending = await mountScreen(pendingRun);
    const pendingHeal = healButton(pending.element);
    expect(pendingHeal.textContent).toBe('Curar');
    expect(pendingHeal.disabled).toBe(true);
  });

  it('disables Curar when current HP is at or above printed HP or missing', async () => {
    for (const currentHp of [10, 12, null]) {
      mounted?.remove();
      const run = expertRun('scenario2', { players: expertPlayers({ currentHp }) });
      const { element } = await mountScreen(run);
      const heal = healButton(element);
      expect(heal.textContent).toBe('Curar');
      expect(heal.disabled).toBe(true);
    }
  });

  it('keeps Curar visible and disabled at the four-obligation limit with the limit message', async () => {
    const random = vi.spyOn(Math, 'random');
    const fullRun = expertRun('scenario2', {
      players: [
        expertPlayer(1, {
          obligations: [
            'ZOLA_ALGORITHM',
            'MEDICAL_EMERGENCY',
            'MARTIAL_LAW',
            'ANTI_HERO_PROPAGANDA',
          ],
        }),
        expertPlayer(2),
      ],
    });
    const repository = new InMemoryRunRepository([fullRun]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(fullRun, repository);

    const card = required(element, '[data-role="player-card"][data-player="1"]');
    const panel = required(card, '[data-role="obligation-panel"]');
    const heal = healButtonForCard(card);
    expect(heal.textContent).toBe('Curar');
    expect(heal.disabled).toBe(true);
    expect(
      Array.from(panel.querySelectorAll('[data-field="obligation"]')).map(
        (fieldElement) => fieldElement.textContent,
      ),
    ).toEqual([
      'Algoritmo de Zola',
      'Emergencia médica',
      'Ley marcial',
      'Propaganda antiheroica',
    ]);
    expect(required(panel, '[data-field="obligation-limit"]').textContent).toBe(
      'Todas las obligaciones han sido añadidas al mazo del jugador',
    );
    expect(healButton(element, 2).disabled).toBe(false);

    heal.click();
    await Promise.resolve();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it('hides the obligation panel and Curar in Normal runs and leaves obligations empty', async () => {
    const run = makeValidRun({
      runId: RUN_ID,
      playerCount: 1,
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      players: [
        {
          playerNumber: 1,
          ...makeValidNormalPlayer({ obligations: [] }),
        },
      ],
      scenarios: scenarioMap('scenario2'),
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(run, repository);

    expect(element.querySelector('[data-role="player-card"]')).not.toBeNull();
    expect(element.querySelector('[data-role="obligation-panel"]')).toBeNull();
    expect(element.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
    expect(element.querySelector('[data-action="heal"]')).toBeNull();
    expect(element.querySelector('[data-field="obligation"]')).toBeNull();
    expect(element.querySelector('[data-field="obligation-limit"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].obligations).toEqual([]);
    expect(stored?.players[0].currentHp).toBeNull();
  });

  it('renders no obsolete Aleatorio obligation controls in an Expert player card', async () => {
    const { element } = await mountScreen(expertRun('scenario2'));
    const card = required(element, '[data-role="player-card"][data-player="1"]');
    expect(healButtonForCard(card).textContent).toBe('Curar');
    expect(card.querySelector('[data-action="add-obligation"]')).toBeNull();
    expect(card.querySelector('[data-role="obligation-popup"]')).toBeNull();
    expect(card.querySelector('[data-action="select-obligation"]')).toBeNull();
    expect(card.querySelector('[data-action="close-obligation-popup"]')).toBeNull();
    expect(card.textContent).not.toContain('Aleatorio');
  });

  it('opens the heal confirmation dialog and cancels without writes, notifications or random draws', async () => {
    const random = vi.spyOn(Math, 'random');
    const run = expertRun('scenario2');
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element, notify } = await mountScreen(run, repository);
    const heal = healButton(element);

    heal.click();
    let dialog = requiredHealDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('heal-dialog-title');
    expect(required(dialog, '#heal-dialog-title').textContent).toBe('Curar');
    expect(dialog.textContent).toContain(
      'Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán sus puntos de vida.',
    );
    expect(required(dialog, '[data-action="cancel-heal"]').textContent).toBe('Cancelar');
    expect(required(dialog, '[data-action="confirm-heal"]').textContent).toBe('Curar');
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();

    required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(heal);

    heal.click();
    dialog = requiredHealDialog();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(heal);

    heal.click();
    dialog = requiredHealDialog();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();

    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(element.dataset.state).toBe('ready');
  });

  it('confirms Curar with a random obligation, restores printed HP and shows the result dialog', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    const run = expertRun('scenario2');
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element, notify } = await mountScreen(run, repository);
    const card = required(element, '[data-role="player-card"][data-player="1"]');
    expect(required(card, '[data-role="current-hp"]').textContent).toBe('HP actual: 6');
    const heal = healButtonForCard(card);

    heal.click();
    const dialog = requiredHealDialog();
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        'Obligación añadida: Algoritmo de Zola',
      );
    });
    expect(random).toHaveBeenCalled();
    expect(put).toHaveBeenCalledOnce();
    expect(notify).not.toHaveBeenCalled();

    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].obligations).toEqual(['ZOLA_ALGORITHM']);
    expect(stored?.players[0].currentHp).toBe(10);
    expect(stored?.players[1].obligations).toBeUndefined();
    expect(stored?.players[1].currentHp).toBe(6);

    expect(document.querySelector('[data-role="heal-dialog"]')).toBe(dialog);
    expect(dialog.querySelector('[data-action="confirm-heal"]')).toBeNull();
    expect(dialog.querySelector('[data-action="cancel-heal"]')).toBeNull();
    const close = required<HTMLButtonElement>(dialog, '[data-action="close-heal"]');
    expect(close.textContent).toBe('Cerrar');
    expect(dialog.querySelectorAll('button')).toHaveLength(1);

    await vi.waitFor(() => {
      const updated = required(element, '[data-role="player-card"][data-player="1"]');
      expect(required(updated, '[data-role="current-hp"]').textContent).toBe('HP actual: 10');
      expect(required(updated, '[data-field="obligation"]').textContent).toBe('Algoritmo de Zola');
      expect(healButtonForCard(updated).disabled).toBe(true);
    });

    close.click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
  });

  it('selects only among unassigned obligations when random is at the low bound', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const run = expertRun('scenario2', {
      players: expertPlayers({ currentHp: 6, obligations: ['ZOLA_ALGORITHM'] }),
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);
    healButton(element).click();
    required<HTMLButtonElement>(document, '[data-action="confirm-heal"]').click();
    await vi.waitFor(() => {
      expect(required(document, '[data-role="heal-result"]').textContent).toBe(
        'Obligación añadida: Emergencia médica',
      );
    });
    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].obligations).toEqual(['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY']);
    expect(stored?.players[0].obligations).toHaveLength(2);
    expect(stored?.players[0].currentHp).toBe(10);
  });

  it('selects only among unassigned obligations when random is near the upper bound', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const run = expertRun('scenario2', {
      players: expertPlayers({ currentHp: 6, obligations: ['ZOLA_ALGORITHM'] }),
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);
    healButton(element).click();
    required<HTMLButtonElement>(document, '[data-action="confirm-heal"]').click();
    await vi.waitFor(() => {
      expect(required(document, '[data-role="heal-result"]').textContent).toBe(
        'Obligación añadida: Propaganda antiheroica',
      );
    });
    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].obligations).toEqual(['ZOLA_ALGORITHM', 'ANTI_HERO_PROPAGANDA']);
    expect(stored?.players[0].obligations).toHaveLength(2);
    expect(stored?.players[0].currentHp).toBe(10);
  });

  it('re-derives the heal confirmation from the latest run after a multi-tab update', async () => {
    // With four remaining obligations, 0.5 picks MARTIAL_LAW from the stale snapshot;
    // after the sync MARTIAL_LAW is held, so three remain and 0.5 picks MEDICAL_EMERGENCY.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const initial = expertRun('scenario2');
    const repository = new InMemoryRunRepository([initial]);
    const controllable = controllableTabSync();
    const { element } = await mountScreen(initial, repository, controllable.sync);

    healButton(element).click();
    const dialog = requiredHealDialog();
    expect(document.body.contains(dialog)).toBe(true);

    const updated = structuredClone(initial);
    updated.players[0].obligations = ['MARTIAL_LAW'];
    updated.players[0].currentHp = 6;
    await repository.put(updated);
    controllable.trigger();

    await vi.waitFor(() => {
      expect(element.dataset.state).toBe('ready');
      expect(
        Array.from(
          element.querySelectorAll(
            '[data-role="player-card"][data-player="1"] [data-field="obligation"]',
          ),
        ).map((field) => field.textContent),
      ).toEqual(['Ley marcial']);
    });
    expect(document.body.contains(dialog)).toBe(true);
    expect(requiredHealDialog()).toBe(dialog);

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]')).toBeTruthy();
    });

    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].obligations).toEqual(['MARTIAL_LAW', 'MEDICAL_EMERGENCY']);
    expect(stored?.players[0].obligations).toContain('MARTIAL_LAW');
    expect(stored?.players[0].currentHp).toBe(10);
    expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
      'Obligación añadida: Emergencia médica',
    );
  });

  it('reports persistence failure in the existing save-error path and does not show a saved obligation result', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const run = expertRun('scenario2');
    const repository = new FailingRepository([run]);
    const { element, notify } = await mountScreen(run, repository);

    healButton(element).click();
    required<HTMLButtonElement>(document, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    });
    await vi.waitFor(() => {
      expect(element.dataset.state).toBe('error');
    });
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    });
    expect(notify).toHaveBeenCalledOnce();
    expect(document.body.textContent).not.toContain('Obligación añadida:');
    expect(document.querySelector('[data-role="heal-result"]')).toBeNull();

    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].obligations).toBeUndefined();
    expect(stored?.players[0].currentHp).toBe(6);
  });

  it('restores carried HP when adding an obligation and prefills the scenario success modal', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const run = expertRun('scenario2');
    const { element, repository } = await mountScreen(run);
    const firstPlayer = required(element, '[data-role="player-card"][data-player="1"]');
    expect(required(firstPlayer, '[data-role="current-hp"]').textContent).toBe('HP actual: 6');

    healButtonForCard(firstPlayer).click();
    required<HTMLButtonElement>(document, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0].obligations).toContain('ZOLA_ALGORITHM');
      expect(stored?.players[0].currentHp).toBe(10);
    });
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-result"]')).not.toBeNull();
    });
    required<HTMLButtonElement>(document, '[data-action="close-heal"]').click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();

    await vi.waitFor(() => {
      expect(
        required(
          element,
          '[data-role="player-card"][data-player="1"] [data-role="current-hp"]',
        ).textContent,
      ).toBe('HP actual: 10');
    });

    const dialog = openSuccessDialog(element, 'scenario2');
    const playerOneHp = required<HTMLInputElement>(
      dialog,
      '[data-role="ending-hp-input"][data-player="1"]',
    );
    expect(playerOneHp.value).toBe('10');
    cancelSuccessDialog();
  });

  it('offers the tech upgrade in the scenario 1 reward step and persists it with the success', async () => {
    const run = expertRun('scenario1');
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element, notify } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();

    const step = required(dialog, '[data-role="scenario-success-step"]');
    expect(step.dataset.step).toBe('rewards');
    const reward = required(dialog, '[data-reward="scenario1-tech-upgrade"]');
    const first = required<HTMLSelectElement>(
      reward,
      '[data-role="tech-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'LASER_CANNON');
    expect(notify).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.players[0].techUpgrade).toBeUndefined();

    const updatedReward = required(dialog, '[data-reward="scenario1-tech-upgrade"]');
    const second = required<HTMLSelectElement>(
      updatedReward,
      '[data-role="tech-upgrade-select"][data-player="2"]',
    );
    setSelectValue(second, 'TACTICAL_SCANNER');
    expect(put).not.toHaveBeenCalled();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
      expect(stored?.players[1].techUpgrade).toBe('TACTICAL_SCANNER');
      expect(stored?.drafts?.techUpgrade).toBeUndefined();
    });
    expect(put).toHaveBeenCalledOnce();
    expect(notify).not.toHaveBeenCalled();

    await vi.waitFor(() => {
      const firstCard = required(element, '[data-role="player-card"][data-player="1"]');
      expect(required(firstCard, '[data-field="tech-upgrade"]').textContent).toBe('Cañón láser');
      expect(firstCard.querySelector('[data-role="tech-upgrade-select"]')).toBeNull();
      const secondCard = required(element, '[data-role="player-card"][data-player="2"]');
      expect(required(secondCard, '[data-field="tech-upgrade"]').textContent).toBe('Escáner táctico');
      expect(secondCard.querySelector('[data-role="tech-upgrade-select"]')).toBeNull();
    });
  });

  it('offers the basic upgrade in the scenario 2 reward step and shows it read-only without opening a draft', async () => {
    const run = expertRun('scenario2');
    const repository = new InMemoryRunRepository([run]);
    const { element, notify } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario2');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();

    const reward = required(dialog, '[data-reward="scenario2-basic-upgrade"]');
    const first = required<HTMLSelectElement>(
      reward,
      '[data-role="basic-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'ATTACK');

    const updatedReward = required(dialog, '[data-reward="scenario2-basic-upgrade"]');
    const second = required<HTMLSelectElement>(
      updatedReward,
      '[data-role="basic-upgrade-select"][data-player="2"]',
    );
    setSelectValue(second, 'THWART');

    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
      expect(stored?.players[1].basicUpgrade).toEqual({ type: 'THWART', tier: 'BASIC' });
      expect(stored?.drafts?.basicUpgrade).toBeUndefined();
    });
    expect(notify).not.toHaveBeenCalled();

    await vi.waitFor(() => {
      const firstCard = required(element, '[data-role="player-card"][data-player="1"]');
      expect(required(firstCard, '[data-field="basic-upgrade"]').textContent).toContain(
        'Mejora básica de Ataque',
      );
      expect(firstCard.querySelector('[data-role="basic-upgrade-select"]')).toBeNull();
      const secondCard = required(element, '[data-role="player-card"][data-player="2"]');
      expect(required(secondCard, '[data-field="basic-upgrade"]').textContent).toContain(
        'Mejora básica de Intervención',
      );
      expect(secondCard.querySelector('[data-role="basic-upgrade-select"]')).toBeNull();
    });
  });

  it('keeps a skipped player unassigned when confirming the scenario 1 reward step', async () => {
    const run = expertRun('scenario1');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();
    const first = required<HTMLSelectElement>(
      required(dialog, '[data-reward="scenario1-tech-upgrade"]'),
      '[data-role="tech-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'LASER_CANNON');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
      expect(stored?.players[1].techUpgrade).toBeUndefined();
    });
  });

  it('reports a persistence failure when confirming the reward step', async () => {
    const run = expertRun('scenario1');
    const repository = new FailingRepository([run]);
    const { element, notify } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();
    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    });
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
    expect(element.dataset.state).toBe('error');
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
    expect(stored?.players[0].techUpgrade).toBeUndefined();
  });

  it('keeps a legacy open upgrade draft resolvable in the player panel', async () => {
    const run = openDraft(expertRun('scenario1'), 'TECH');
    const repository = new InMemoryRunRepository([run]);
    const { element, notify } = await mountScreen(run, repository);

    const firstCard = required(element, '[data-role="player-card"][data-player="1"]');
    const firstSelect = required<HTMLSelectElement>(firstCard, '[data-role="tech-upgrade-select"]');
    expect(firstSelect.disabled).toBe(false);
    setSelectValue(firstSelect, 'LASER_CANNON');

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.drafts?.techUpgrade?.resolutions['1']).toEqual({
        status: 'SELECTED',
        value: 'LASER_CANNON',
      });
      expect(stored?.players[0].techUpgrade).toBeUndefined();
    });

    const secondCard = required(element, '[data-role="player-card"][data-player="2"]');
    const secondSelect = required<HTMLSelectElement>(secondCard, '[data-role="tech-upgrade-select"]');
    expect(secondSelect.disabled).toBe(false);
    setSelectValue(secondSelect, 'TACTICAL_SCANNER');

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
      expect(stored?.players[1].techUpgrade).toBe('TACTICAL_SCANNER');
      expect(stored?.drafts?.techUpgrade?.finalized).toBe(true);
    });
    expect(notify).not.toHaveBeenCalled();
  });

  it('keeps Scenario 1 weapons out of the run until assigned and summarizes them after success', async () => {
    const run = expertRun('scenario1');
    const { element, repository } = await mountScreen(run);

    expect(element.querySelector('[data-role="weapon-checkbox"]')).toBeNull();
    expect(
      required(element, '[data-role="scenario-row"][data-scenario="scenario1"]').querySelector(
        '[data-role="scenario-options-summary"]',
      ),
    ).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.querySelectorAll('[data-role="weapon-checkbox"]')).toHaveLength(4);
    const laser = required<HTMLInputElement>(
      dialog,
      '[data-role="weapon-checkbox"][data-weapon="LASER_RIFLE"]',
    );
    setCheckbox(laser, true);

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario1.experimentalWeaponsAdded).toEqual(['LASER_RIFLE']);
    });

    await vi.waitFor(() => {
      const summary = required(
        element,
        '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="scenario-options-summary"]',
      );
      expect(summary.textContent).toContain('Fusil láser');
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
      expect(
        required(element, '[data-role="scenario-row"][data-scenario="scenario1"]').querySelector(
          '[data-role="weapon-checkbox"]',
        ),
      ).toBeNull();
    });
  });

  it('shows the Scenario 1 experimental weapons legend and instruction in the success modal', async () => {
    const run = expertRun('scenario1');
    const { element } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario1');
    const options = required(dialog, '[data-role="scenario-success-options"]');
    const fieldset = Array.from(options.querySelectorAll<HTMLFieldSetElement>('fieldset')).find(
      (candidate) => {
        const legend = Array.from(candidate.children).find((child) => child.tagName === 'LEGEND');
        return legend?.textContent === 'Armas experimentales';
      },
    );
    if (fieldset === undefined) {
      throw new Error('Expected fieldset with legend "Armas experimentales"');
    }
    const instruction = required<HTMLParagraphElement>(
      fieldset,
      'p[data-role="scenario-instruction"]',
    );
    expect(instruction.tagName).toBe('P');
    expect(instruction.textContent).toBe(
      'Marca cada accesorio de Armas experimentales que haya entrado en juego durante el escenario.',
    );
    expect(fieldset.querySelectorAll('[data-role="weapon-checkbox"]')).toHaveLength(4);
    cancelSuccessDialog();
  });

  it('reopens the Scenario 1 modal pre-filled and resets weapons on reverting to pending', async () => {
    const run = expertRun('scenario1');
    const { element, repository } = await mountScreen(run);

    let dialog = openSuccessDialog(element, 'scenario1');
    setCheckbox(
      required<HTMLInputElement>(
        dialog,
        '[data-role="weapon-checkbox"][data-weapon="LASER_RIFLE"]',
      ),
      true,
    );
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    });

    required(
      element,
      '[data-action="revert-scenario"][data-scenario="scenario1"][data-target="CURRENT"]',
    ).click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
    });

    dialog = openSuccessDialog(element, 'scenario1');
    expect(
      required<HTMLInputElement>(
        dialog,
        '[data-role="weapon-checkbox"][data-weapon="LASER_RIFLE"]',
      ).checked,
    ).toBe(true);
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    });

    required(
      element,
      '[data-action="revert-scenario"][data-scenario="scenario1"][data-target="PENDING"]',
    ).click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario1.experimentalWeaponsAdded).toEqual([]);
    });
    expect(
      required(element, '[data-role="scenario-row"][data-scenario="scenario1"]').querySelector(
        '[data-role="scenario-options-summary"]',
      ),
    ).toBeNull();
  });

  it('keeps Scenario 2 delay counter edits in the dialog draft and persists them with the result on confirm', async () => {
    const run = expertRun('scenario2');
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(run, repository);

    expect(element.querySelector('[data-role="delay-counter"]')).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario2');
    const input = required<HTMLInputElement>(dialog, '[data-role="delay-counter"]');
    setInputValue(input, '3');
    expect(put).not.toHaveBeenCalled();

    cancelSuccessDialog();
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario2.delayCountersOnMainScheme).toBeUndefined();

    const reopened = openSuccessDialog(element, 'scenario2');
    const reopenedInput = required<HTMLInputElement>(reopened, '[data-role="delay-counter"]');
    expect(reopenedInput.value).toBe('0');
    setInputValue(reopenedInput, '3');
    confirmSuccessDialog();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario2.delayCountersOnMainScheme).toBe(3);
    });
    expect(put).toHaveBeenCalledOnce();

    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario2"]');
      const summary = required(row, '[data-role="scenario-options-summary"]');
      expect(summary.textContent).toContain('Contadores de retraso: 3');
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
      expect(row.querySelector('[data-role="delay-counter"]')).toBeNull();
    });
  });

  it('preserves legacy removed-ally strings when editing and summarizing Scenario 4', async () => {
    const run = expertRun('scenario4', {
      scenarios: scenarioMap('scenario4', {
        scenario4: { alliesRemovedFromCampaign: ['SHANG_CHI'] },
      }),
    });
    run.players[0].rescuedAlly = ['SHANG_CHI'];
    const { element, repository } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario4');
    const legacy = required<HTMLInputElement>(
      dialog,
      '[data-role="removed-ally"][data-ally="SHANG_CHI"]',
    );
    expect(legacy.checked).toBe(true);
    expect(legacy.disabled).toBe(false);
    expect(dialog.textContent).toContain('Shang-Chi queda eliminada el resto de la campaña.');

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario4.alliesRemovedFromCampaign).toEqual(['SHANG_CHI']);
    });

    await vi.waitFor(() => {
      const summary = required(
        element,
        '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="scenario-options-summary"]',
      );
      expect(summary.textContent).toContain('SHANG_CHI');
      expect(summary.textContent).toContain('Shang-Chi queda eliminada el resto de la campaña.');
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
    });
  });

  it('allows removing a legacy removed-ally string from the Scenario 4 modal', async () => {
    const run = expertRun('scenario4', {
      scenarios: scenarioMap('scenario4', {
        scenario4: { alliesRemovedFromCampaign: ['SHANG_CHI'] },
      }),
    });
    const { element, repository } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario4');
    const legacy = required<HTMLInputElement>(
      dialog,
      '[data-role="removed-ally"][data-ally="SHANG_CHI"]',
    );
    setCheckbox(legacy, false);

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario4.alliesRemovedFromCampaign).toEqual([]);
    });
  });

  it('clears removed allies when the Hydra prison is defeated in the Scenario 4 modal', async () => {
    const run = expertRun('scenario4', {
      scenarios: scenarioMap('scenario4', {
        scenario4: { alliesRemovedFromCampaign: ['SHANG_CHI'] },
      }),
    });
    const { element, repository } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario4');
    const prison = required<HTMLInputElement>(dialog, '[data-role="hydra-prison-defeated"]');
    setCheckbox(prison, true);

    expect(dialog.textContent).toContain(
      'La cárcel está derrotada; la lista de aliados eliminados se ha vaciado.',
    );
    expect((await repository.get(RUN_ID))?.scenarios.scenario4.hydraPrisonDefeated).toBeUndefined();

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario4.hydraPrisonDefeated).toBe(true);
      expect(stored?.scenarios.scenario4.alliesRemovedFromCampaign).toEqual([]);
    });

    await vi.waitFor(() => {
      const summary = required(
        element,
        '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="scenario-options-summary"]',
      );
      expect(summary.textContent).toContain('Cárcel de Hydra derrotada: Sí');
    });
  });

  it('keeps terminal runs read-only, removing the old Scenario 4 editing exception', async () => {
    const run = expertRun('scenario5', {
      status: 'COMPLETED' as const,
      endDate: TODAY,
      players: [
        expertPlayer(1, {
          techUpgrade: 'LASER_CANNON',
          basicUpgrade: { type: 'ATTACK', tier: 'BASIC' },
        }),
        expertPlayer(2),
      ],
      scenarios: scenarioMap('scenario5', {
        scenario4: {
          status: 'SUCCESSFUL',
          hydraPrisonDefeated: true,
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [],
        },
      }),
    });
    const { element } = await mountScreen(run);

    const firstPlayer = required(element, '[data-role="player-card"][data-player="1"]');
    expect(required(firstPlayer, '[data-field="tech-upgrade"]').textContent).toBe('Cañón láser');
    expect(required(firstPlayer, '[data-field="basic-upgrade"]').textContent).toContain(
      'Mejora básica de Ataque',
    );
    expect(element.querySelector('[data-role="tech-upgrade-select"]')).toBeNull();
    expect(element.querySelector('[data-role="basic-upgrade-select"]')).toBeNull();
    expect(
      required(firstPlayer, '[data-role="obligation-panel"]').querySelector('[data-action="heal"]'),
    ).toBeNull();
    const heal = healButtonForCard(firstPlayer);
    expect(heal.textContent).toBe('Curar');
    expect(heal.disabled).toBe(true);
    expect(firstPlayer.querySelector('[data-action="add-obligation"]')).toBeNull();
    expect(element.querySelector('[data-action="revert-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(
      element.querySelector(
        '[data-role="hydra-prison-defeated"], [data-role="weapon-checkbox"], [data-role="removed-ally"]',
      ),
    ).toBeNull();

    const summary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="scenario-options-summary"]',
    );
    expect(summary.textContent).toContain('Cárcel de Hydra derrotada: Sí');
    expect(summary.textContent).toContain('Jugadores que acabaron en modo Héroe: Spider-Man');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();

    mounted?.remove();
    const legacyRun = openDraft(
      expertRun('scenario5', {
        status: 'COMPLETED' as const,
        endDate: TODAY,
        scenarios: scenarioMap('scenario5', {
          scenario4: {
            status: 'SUCCESSFUL',
            hydraPrisonDefeated: true,
            playersEndedInHeroMode: [1],
            playersEngagedWithEnemy: [],
          },
        }),
      }),
      'TECH',
    );
    const legacyView = await mountScreen(legacyRun);
    const legacyTechSelects = legacyView.element.querySelectorAll<HTMLSelectElement>(
      '[data-role="tech-upgrade-select"]',
    );
    expect(legacyTechSelects.length).toBeGreaterThan(0);
    expect(Array.from(legacyTechSelects).every((select) => select.disabled)).toBe(true);
    expect(legacyView.element.querySelector('[data-role="basic-upgrade-select"]')).toBeNull();
  });

  it('keeps Curar visible and disabled for abandoned and lost Expert runs', async () => {
    for (const status of ['ABANDONED', 'LOST'] as const) {
      mounted?.remove();
      const run = expertRun('scenario2', { status, endDate: TODAY });
      const { element } = await mountScreen(run);
      const heal = healButton(element);
      expect(heal.textContent).toBe('Curar');
      expect(heal.disabled).toBe(true);
    }
  });

  it('opens a legacy run with removed-ally strings without writing on load', async () => {
    const legacy = expertRun('scenario5', {
      scenarios: scenarioMap('scenario5', {
        scenario4: {
          status: 'SUCCESSFUL',
          hydraPrisonDefeated: false,
          alliesRemovedFromCampaign: ['SHANG_CHI'],
        },
      }),
    });
    legacy.players[0].rescuedAlly = ['SHANG_CHI'];
    const repository = new InMemoryRunRepository([legacy]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(legacy, repository);

    expect(put).not.toHaveBeenCalled();
    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario4"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('SHANG_CHI');
    expect(summary.textContent).toContain('Shang-Chi queda eliminada el resto de la campaña.');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
    expect(row.querySelector('[data-role="removed-ally"]')).toBeNull();
  });

  it('opens an empty Scenario 5 modal and renders no Scenario 5 summary', async () => {
    const run = expertRun('scenario5');
    const { element } = await mountScreen(run);

    const dialog = openSuccessDialog(element, 'scenario5');
    const options = required(dialog, '[data-role="scenario-success-options"]');
    expect(options.children).toHaveLength(1);
    const hpFieldset = required(options, '[data-role="ending-hp-fields"]');
    expect(hpFieldset.tagName).toBe('FIELDSET');
    expect(options.children[0]).toBe(hpFieldset);
    expect(
      options.querySelectorAll('input[type="checkbox"], select, textarea, button'),
    ).toHaveLength(0);
    expect(
      dialog.querySelector(
        '[data-role="weapon-checkbox"], [data-role="rescued-ally"], [data-role="delay-counter"], ' +
          '[data-role="removed-ally"], [data-role="hydra-prison-defeated"]',
      ),
    ).toBeNull();
    cancelSuccessDialog();

    const successful = expertRun('scenario5', {
      scenarios: scenarioMap('scenario5', { scenario5: { status: 'SUCCESSFUL' } }),
    });
    mounted?.remove();
    const view = await mountScreen(successful);
    expect(
      required(view.element, '[data-role="scenario-row"][data-scenario="scenario5"]').querySelector(
        '[data-role="scenario-options-summary"]',
      ),
    ).toBeNull();
  });

  it('reopens the Scenario 1 reward step pre-filled with the recorded tech upgrade after reverting to current', async () => {
    const run = expertRun('scenario1');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();
    const first = required<HTMLSelectElement>(
      required(dialog, '[data-reward="scenario1-tech-upgrade"]'),
      '[data-role="tech-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'LASER_CANNON');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
    });
    await vi.waitFor(() => {
      expect(
        required(element, '[data-role="scenario-row"][data-scenario="scenario1"]').dataset.status,
      ).toBe('SUCCESSFUL');
    });

    required(
      element,
      '[data-action="revert-scenario"][data-scenario="scenario1"][data-target="CURRENT"]',
    ).click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
    });
    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
      expect(row.dataset.status).toBe('CURRENT');
      expect(row.querySelector('[data-role="scenario-rewards-summary"]')).toBeNull();
    });

    const reopened = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(reopened, '[data-action="next-step"]').click();
    expect(required(reopened, '[data-role="scenario-success-step"]').dataset.step).toBe('rewards');
    const prefilled = required<HTMLSelectElement>(
      required(reopened, '[data-reward="scenario1-tech-upgrade"]'),
      '[data-role="tech-upgrade-select"][data-player="1"]',
    );
    expect(prefilled.value).toBe('LASER_CANNON');
    const second = required<HTMLSelectElement>(
      required(reopened, '[data-reward="scenario1-tech-upgrade"]'),
      '[data-role="tech-upgrade-select"][data-player="2"]',
    );
    expect(second.value).toBe('');
    expect(Array.from(second.options).map((option) => option.value)).not.toContain('LASER_CANNON');
    cancelSuccessDialog();
  });

  it('reopens the Scenario 2 reward step pre-filled with the recorded basic upgrade after reverting to current', async () => {
    const run = expertRun('scenario2');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario2');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();
    const first = required<HTMLSelectElement>(
      required(dialog, '[data-reward="scenario2-basic-upgrade"]'),
      '[data-role="basic-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'ATTACK');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
    });
    await vi.waitFor(() => {
      expect(
        required(element, '[data-role="scenario-row"][data-scenario="scenario2"]').dataset.status,
      ).toBe('SUCCESSFUL');
    });

    required(
      element,
      '[data-action="revert-scenario"][data-scenario="scenario2"][data-target="CURRENT"]',
    ).click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
      expect(stored?.players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
    });

    const reopened = openSuccessDialog(element, 'scenario2');
    required<HTMLButtonElement>(reopened, '[data-action="next-step"]').click();
    expect(required(reopened, '[data-role="scenario-success-step"]').dataset.step).toBe('rewards');
    const prefilled = required<HTMLSelectElement>(
      required(reopened, '[data-reward="scenario2-basic-upgrade"]'),
      '[data-role="basic-upgrade-select"][data-player="1"]',
    );
    expect(prefilled.value).toBe('ATTACK');
    cancelSuccessDialog();
  });

  it('resets Scenario 1 tech upgrades and hides the reward summary after reverting to pending', async () => {
    const run = expertRun('scenario1');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();
    const first = required<HTMLSelectElement>(
      required(dialog, '[data-reward="scenario1-tech-upgrade"]'),
      '[data-role="tech-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'LASER_CANNON');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
    });
    await vi.waitFor(() => {
      expect(
        required(element, '[data-role="scenario-row"][data-scenario="scenario1"]').dataset.status,
      ).toBe('SUCCESSFUL');
    });

    required(
      element,
      '[data-action="revert-scenario"][data-scenario="scenario1"][data-target="PENDING"]',
    ).click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.players[0].techUpgrade).toBeUndefined();
      expect(stored?.players[1].techUpgrade).toBeUndefined();
    });
    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
      expect(row.dataset.status).toBe('CURRENT');
      expect(row.querySelector('[data-role="scenario-rewards-summary"]')).toBeNull();
    });

    const reopened = openSuccessDialog(element, 'scenario1');
    required<HTMLButtonElement>(reopened, '[data-action="next-step"]').click();
    const reset = required<HTMLSelectElement>(
      required(reopened, '[data-reward="scenario1-tech-upgrade"]'),
      '[data-role="tech-upgrade-select"][data-player="1"]',
    );
    expect(reset.value).toBe('');
    cancelSuccessDialog();
  });

  it('resets Scenario 2 basic upgrades and hides the reward summary after reverting to pending', async () => {
    const run = expertRun('scenario2');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountScreen(run, repository);

    const dialog = openSuccessDialog(element, 'scenario2');
    required<HTMLButtonElement>(dialog, '[data-action="next-step"]').click();
    const first = required<HTMLSelectElement>(
      required(dialog, '[data-reward="scenario2-basic-upgrade"]'),
      '[data-role="basic-upgrade-select"][data-player="1"]',
    );
    setSelectValue(first, 'ATTACK');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
    });
    await vi.waitFor(() => {
      expect(
        required(element, '[data-role="scenario-row"][data-scenario="scenario2"]').dataset.status,
      ).toBe('SUCCESSFUL');
    });

    required(
      element,
      '[data-action="revert-scenario"][data-scenario="scenario2"][data-target="PENDING"]',
    ).click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
      expect(stored?.players[0].basicUpgrade).toBeUndefined();
      expect(stored?.players[1].basicUpgrade).toBeUndefined();
    });
    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario2"]');
      expect(row.dataset.status).toBe('CURRENT');
      expect(row.querySelector('[data-role="scenario-rewards-summary"]')).toBeNull();
    });

    const reopened = openSuccessDialog(element, 'scenario2');
    required<HTMLButtonElement>(reopened, '[data-action="next-step"]').click();
    const reset = required<HTMLSelectElement>(
      required(reopened, '[data-reward="scenario2-basic-upgrade"]'),
      '[data-role="basic-upgrade-select"][data-player="1"]',
    );
    expect(reset.value).toBe('');
    cancelSuccessDialog();
  });
});
