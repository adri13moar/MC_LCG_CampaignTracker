import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from '../../campaign-run-detail/ui/run-detail-screen';
import type { RunDetailDeps } from '../../campaign-run-detail/ui/run-detail-screen';

const RUN_ID = '001-SMPP-LEADERSHIP-001';
const TODAY = '2026-11-23';
let mounted: HTMLElement | null = null;

function scenarioMap(current: string): Record<string, { status: 'SUCCESSFUL' | 'CURRENT' | 'PENDING' | 'FAILED' }> {
  const keys = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'];
  return Object.fromEntries(
    keys.map((key) => {
      const index = keys.indexOf(key);
      const currentIndex = keys.indexOf(current);
      const status = index < currentIndex ? 'SUCCESSFUL' : index === currentIndex ? 'CURRENT' : 'PENDING';
      return [key, { status }];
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
    onBack: vi.fn(),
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

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
});

describe('campaign 001 detail controls', () => {
  it('renders upgrade, ally and obligation controls only where the rules allow them', async () => {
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
    expect(required(firstPlayer, '[data-role="rescued-ally"]')).toBeTruthy();
    expect(required(firstPlayer, '[data-action="add-obligation"]')).toBeTruthy();
  });

  it('shows No disponible placeholders for a legacy run without writing on load', async () => {
    const repository = new InMemoryRunRepository([expertRun('scenario2')]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountScreen(expertRun('scenario2'), repository);

    const firstPlayer = required(element, '[data-role="player-entry"][data-player="1"]');
    expect(required(firstPlayer, '[data-field="tech-upgrade"]').textContent).toBe('No disponible');
    expect(required(firstPlayer, '[data-field="basic-upgrade"]').textContent).toBe('No disponible');
    expect(required(firstPlayer, '[data-field="rescued-ally"]').textContent).toBe('No disponible');
    expect(put).not.toHaveBeenCalled();
  });

  it('explains an ally already held by another player', async () => {
    const run = expertRun('scenario3');
    run.players[0].rescuedAlly = ['WHITE_TIGER' as never];
    const { element } = await mountScreen(run);

    const held = [...element.querySelectorAll<HTMLInputElement>('[data-role="rescued-ally-checkbox"]')].filter(
      (input) => input.getAttribute('aria-label') === 'Tigre Blanco',
    );
    expect(held.length).toBeGreaterThan(1);
    const blocked = held.find((input) => input.disabled);
    expect(blocked).toBeDefined();
    expect(
      blocked?.closest('[data-role="rescued-ally"]')?.textContent,
    ).toContain('Este aliado ya está seleccionado por otro jugador');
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

  it('opens the tech draft after scenario 1 succeeds and persists the resolution', async () => {
    const repository = new InMemoryRunRepository([expertRun('scenario1')]);
    const { element, notify } = await mountScreen(expertRun('scenario1'), repository);

    required(element, '[data-action="succeed"][data-scenario="scenario1"]').click();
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

  it('renders scenario data fields only while editable and supports reversion', async () => {
    const run = expertRun('scenario2');
    const { element, repository } = await mountScreen(run);

    expect(required(element, '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="weapon-checkbox"]'))
      .toBeTruthy();
    expect(element.querySelector('[data-role="scenario-row"][data-scenario="scenario4"] [data-role="hydra-prison-defeated"]'))
      .toBeNull();

    const firstWeapon = required(element, '[data-role="weapon-checkbox"][data-weapon="LASER_RIFLE"]') as HTMLInputElement;
    firstWeapon.checked = true;
    firstWeapon.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.experimentalWeaponsAdded).toEqual(['LASER_RIFLE']);
    });

    required(element, '[data-action="revert-scenario"][data-scenario="scenario1"][data-target="PENDING"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario2.status).toBe('PENDING');
    });
  });

  it('disables the new controls in a terminal run', async () => {
    const run = {
      ...expertRun('scenario2'),
      status: 'COMPLETED' as const,
      endDate: TODAY,
      scenarios: scenarioMap('scenario5'),
    };
    const { element } = await mountScreen(run);

    expect((required(element, '[data-role="tech-upgrade-select"]') as HTMLSelectElement).disabled).toBe(true);
    expect((required(element, '[data-action="add-obligation"]') as HTMLButtonElement).disabled).toBe(true);
    expect((required(element, '[data-role="rescued-ally-checkbox"]') as HTMLInputElement).disabled).toBe(true);
    expect(element.querySelector('[data-action="revert-scenario"]')).toBeNull();
  });

  it('keeps successful Scenario 4 data editable in a terminal run with a frozen tier', async () => {
    const run = expertRun('scenario5', {
      status: 'COMPLETED' as const,
      endDate: TODAY,
      players: [1, 2].map((playerNumber) => ({
        playerNumber,
        ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp: 6 }),
        basicUpgrade: { type: 'ATTACK' as const, tier: 'IMPROVED' as const },
      })),
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' as const },
        scenario2: { status: 'SUCCESSFUL' as const },
        scenario3: { status: 'SUCCESSFUL' as const },
        scenario4: { status: 'SUCCESSFUL' as const, hydraPrisonDefeated: false },
        scenario5: { status: 'SUCCESSFUL' as const },
      },
    } as Partial<CampaignRun>);
    const { element, repository } = await mountScreen(run);

    const prison = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="hydra-prison-defeated"]',
    ) as HTMLInputElement;
    expect(prison.disabled).toBe(false);
    prison.checked = true;
    prison.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.hydraPrisonDefeated).toBe(true);
      expect(stored?.players[0].basicUpgrade?.tier).toBe('IMPROVED');
    });

    const weapon = element.querySelector(
      '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="weapon-checkbox"]',
    ) as HTMLInputElement | null;
    expect(weapon?.disabled).toBe(true);
  });
});
