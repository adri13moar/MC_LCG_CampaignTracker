import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun, ScenarioEntry, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from '../../campaign-run-detail/ui/run-detail-screen';
import type { RunDetailDeps } from '../../campaign-run-detail/ui/run-detail-screen';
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

function tabSync(): TabSync {
  return { subscribe: () => () => undefined, publish: vi.fn(), close: vi.fn() };
}

async function mountScreen(
  run: CampaignRun,
  repository = new InMemoryRunRepository([run]),
): Promise<{ element: HTMLElement; repository: InMemoryRunRepository; notify: ReturnType<typeof vi.fn> }> {
  const notify = vi.fn();
  const deps: RunDetailDeps = {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify,
    confirm: vi.fn(() => true),
    tabSync: tabSync(),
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

function setCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  removeSuccessDialog();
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

    const firstPlayer = required(element, '[data-role="player-entry"][data-player="1"]');
    expect(required(firstPlayer, '[data-field="tech-upgrade"]').textContent).toBe('Cañón láser');
    expect(required(firstPlayer, '[data-field="basic-upgrade"]').textContent).toContain('Mejora básica de Ataque');
    expect(required(firstPlayer, '[data-action="add-obligation"]')).toBeTruthy();
    expect(firstPlayer.querySelector('[data-role="rescued-ally"]')).toBeNull();
    expect(element.querySelector('[data-role="rescued-ally-checkbox"]')).toBeNull();
  });

  it('shows No disponible placeholders for a legacy run without writing on load', async () => {
    const repository = new InMemoryRunRepository([expertRun('scenario2')]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(expertRun('scenario2'), repository);

    const firstPlayer = required(element, '[data-role="player-entry"][data-player="1"]');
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

  it('opens the obligation popup, adds an unassigned obligation and shows the four-obligation message', async () => {
    const run = expertRun('scenario2');
    const { element, repository } = await mountScreen(run);
    const firstPlayer = required(element, '[data-role="player-entry"][data-player="1"]');

    required(firstPlayer, '[data-action="add-obligation"]').click();
    const popup = required(firstPlayer, '[data-role="obligation-popup"]');
    expect(popup.querySelectorAll('[data-action="select-obligation"]')).toHaveLength(4);

    required(popup, '[data-action="select-obligation"][data-obligation="ZOLA_ALGORITHM"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].obligations).toContain('ZOLA_ALGORITHM');
    });
    expect(element.querySelector('[data-role="obligation-popup"]')).toBeNull();

    const full = expertRun('scenario2', {
      players: [1, 2].map((playerNumber) => ({
        playerNumber,
        ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp: 6 }),
        obligations: ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY', 'MARTIAL_LAW', 'ANTI_HERO_PROPAGANDA'] as const,
      })),
    } as Partial<CampaignRun>);
    mounted?.remove();
    const fullView = await mountScreen(full);
    expect(required(fullView.element, '[data-field="obligation-limit"]').textContent).toBe(
      'Todas las obligaciones han sido añadidas al mazo del jugador',
    );
  });

  it('restores carried HP when adding an obligation and prefills the scenario success modal', async () => {
    const run = expertRun('scenario2');
    const { element, repository } = await mountScreen(run);
    const firstPlayer = required(element, '[data-role="player-entry"][data-player="1"]');
    expect(required(firstPlayer, '[data-role="current-hp"]').textContent).toBe('HP actual: 6');

    required(firstPlayer, '[data-action="add-obligation"]').click();
    const popup = required(firstPlayer, '[data-role="obligation-popup"]');
    required(popup, '[data-action="select-obligation"][data-obligation="ZOLA_ALGORITHM"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0].obligations).toContain('ZOLA_ALGORITHM');
      expect(stored?.players[0].currentHp).toBe(10);
    });
    await vi.waitFor(() => {
      expect(
        required(
          element,
          '[data-role="player-entry"][data-player="1"] [data-role="current-hp"]',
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

  it('opens the tech draft after scenario 1 succeeds and persists the resolution', async () => {
    const repository = new InMemoryRunRepository([expertRun('scenario1')]);
    const { element, notify } = await mountScreen(expertRun('scenario1'), repository);

    openSuccessDialog(element, 'scenario1').querySelector<HTMLButtonElement>(
      '[data-action="confirm-success"]',
    )?.click();
    await vi.waitFor(() => {
      expect((required(element, '[data-role="tech-upgrade-select"]') as HTMLSelectElement).disabled).toBe(false);
    });
    const select = required(element, '[data-role="tech-upgrade-select"]') as HTMLSelectElement;
    select.value = 'LASER_CANNON';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(notify).not.toHaveBeenCalled();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.drafts?.techUpgrade?.resolutions['1']).toEqual({
        status: 'SELECTED',
        value: 'LASER_CANNON',
      });
      expect(stored?.players[0].techUpgrade).toBeUndefined();
    });

    const selects = element.querySelectorAll<HTMLSelectElement>('[data-role="tech-upgrade-select"]');
    const second = selects[1];
    expect(second.disabled).toBe(false);
    second.value = 'TACTICAL_SCANNER';
    second.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0].techUpgrade).toBe('LASER_CANNON');
      expect(stored?.players[1].techUpgrade).toBe('TACTICAL_SCANNER');
      expect(stored?.drafts?.techUpgrade?.finalized).toBe(true);
    });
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

    expect((required(element, '[data-role="tech-upgrade-select"]') as HTMLSelectElement).disabled).toBe(true);
    expect((required(element, '[data-action="add-obligation"]') as HTMLButtonElement).disabled).toBe(true);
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
});
