import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps, RunDetailScreen } from './run-detail-screen';
import {
  cancelSuccessDialog,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-12-09';
const RUN_ID = '004-REPUTATION-TEST';

function calculator(victoryPoints: number, checked = 0) {
  return {
    victoryPoints,
    noMinionsInPlay: checked >= 1,
    noSideSchemesInPlay: checked >= 2,
    noMainSchemeThreat: checked >= 3,
    under18AccelerationTokens: checked >= 4,
    noHeroDefeated: checked >= 5,
  };
}

function run004(overrides: Partial<Omit<CampaignRun, 'scenarios'>> & { scenarios?: CampaignRun['scenarios'] } = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '004',
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function players(count: number): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` }),
  }));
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

function required(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function expectNoInlineOptionControls(root: ParentNode): void {
  for (const selector of [
    '[data-role="victory-points"]',
    '[data-role="reputation-condition"]',
    '[data-role="scenario-reputation-total"]',
    '[data-role="community-service"]',
    '[data-action="community-random"]',
    '[data-role="waking-nightmare"]',
    '[data-action="nightmare-increment"]',
    '[data-action="nightmare-decrement"]',
    '[data-role="light-at-end-threat"]',
    '[data-role="last-ones-standing"]',
    '[data-role="villain-select"]',
    '[data-action="add-villain"]',
    '[data-action="remove-villain"]',
    '[data-role="inherited-villains"]',
    '[data-role="final-reputation-score"]',
    '[data-action="clear-final-score"]',
  ]) {
    expect(root.querySelector(selector)).toBeNull();
  }
}

async function mountRun(
  run: CampaignRun,
  repository: RunRepository = new InMemoryRunRepository([run]),
  tabSync: TabSync = createTabSync(),
): Promise<{ screen: RunDetailScreen; element: HTMLElement; deps: RunDetailDeps }> {
  const deps: RunDetailDeps = {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Motivos Siniestros',
    tabSync,
  };
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  await screen.load();
  return { screen, element: screen.element, deps };
}

afterEach(() => {
  document.body.replaceChildren();
  removeSuccessDialog();
  vi.restoreAllMocks();
});

describe('campaign 004 reputation track and calculator', () => {
  it('derives the actual sum, caps reached markers and renders no inline calculators', async () => {
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(10) },
        scenario2: { status: 'CURRENT', reputationCalculator: calculator(4) },
        scenario3: { status: 'SUCCESSFUL', reputationCalculator: calculator(20) },
        scenario4: { status: 'FAILED', reputationCalculator: calculator(20) },
        scenario5: { status: 'PENDING', finalReputationScore: 25 },
      },
    });
    const { element } = await mountRun(run);
    const track = required(element, '[data-role="reputation-track"]');

    expect(track.dataset.value).toBe('30');
    expect(track.textContent).toContain('30');
    expect(required(track, '[data-level="25"]').dataset.reached).toBe('true');
    expectNoInlineOptionControls(element);

    const successSummary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="scenario-options-summary"]',
    );
    expect(successSummary.textContent).toContain('Puntos de Victoria: 10');
    expect(successSummary.textContent).toContain('Total de reputación: 10');
    const failedRow = required(element, '[data-role="scenario-row"][data-scenario="scenario4"]');
    expect(failedRow.querySelector('[data-role="scenario-options-summary"]')).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario2');
    const victory = required(
      dialog,
      '[data-role="victory-points"][data-scenario="scenario2"]',
    ) as HTMLInputElement;
    expect(victory.value).toBe('4');
    expect(victory.disabled).toBe(false);
    expect(
      dialog.querySelectorAll('[data-role="reputation-condition"][data-scenario="scenario2"]'),
    ).toHaveLength(5);
    cancelSuccessDialog();
    expect(run).not.toHaveProperty('reputationTrackValue');
  });

  it('keeps modal calculator edits on the draft and persists options plus success in one write with a single milestone dialog', async () => {
    const run = run004();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);
    expectNoInlineOptionControls(element);
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(put).not.toHaveBeenCalled();
    expect(
      dialog.querySelectorAll('[data-role="reputation-condition"][data-scenario="scenario1"]'),
    ).toHaveLength(5);
    const victory = required(
      dialog,
      '[data-role="victory-points"][data-scenario="scenario1"]',
    ) as HTMLInputElement;
    expect(victory.min).toBe('0');
    expect(victory.step).toBe('1');
    expect(victory.value).toBe('0');
    expect(required(dialog, '[data-role="scenario-reputation-total"]').textContent).toBe(
      'Total de reputación: 0',
    );

    victory.value = '7';
    victory.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    expect(required(dialog, '[data-role="scenario-reputation-total"]').textContent).toBe(
      'Total de reputación: 7',
    );
    const refreshedVictory = required(
      dialog,
      '[data-role="victory-points"][data-scenario="scenario1"]',
    ) as HTMLInputElement;
    expect(refreshedVictory.value).toBe('7');

    const condition = required(
      dialog,
      '[data-role="reputation-condition"][data-scenario="scenario1"][data-condition="noHeroDefeated"]',
    ) as HTMLInputElement;
    expect(condition.checked).toBe(false);
    condition.checked = true;
    condition.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    expect(required(dialog, '[data-role="scenario-reputation-total"]').textContent).toBe(
      'Total de reputación: 8',
    );
    const kept = required(
      dialog,
      '[data-role="reputation-condition"][data-scenario="scenario1"][data-condition="noHeroDefeated"]',
    ) as HTMLInputElement;
    expect(kept.checked).toBe(true);

    const select = required(
      dialog,
      '[data-role="community-service"][data-scenario="scenario1"]',
    ) as HTMLSelectElement;
    select.value = '4';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    expect(
      (
        required(
          dialog,
          '[data-role="community-service"][data-scenario="scenario1"]',
        ) as HTMLSelectElement
      ).value,
    ).toBe('4');
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();

    confirmSuccessDialog();
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario1.reputationCalculator).toEqual({
        ...calculator(7),
        noHeroDefeated: true,
      });
      expect(stored?.scenarios.scenario1.communityServiceCard).toBe('4');
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    });
    await vi.waitFor(() => {
      expect(required(element, '[data-role="reputation-track"]').dataset.value).toBe('8');
    });
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).toHaveBeenCalledTimes(1);
    const milestone = required(document.body, '[data-role="milestone-dialog"]');
    expect(milestone.textContent).toContain('Nivel 1');
    expect(milestone.textContent).toContain('Nivel 5');
    expect(document.querySelectorAll('[data-role="milestone-dialog"]')).toHaveLength(1);
    const summary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="scenario-options-summary"]',
    );
    expect(summary.textContent).toContain('Puntos de Victoria: 7');
    expect(summary.textContent).toContain('Total de reputación: 8');
    expect(summary.textContent).toContain('Ningún Superhéroe ha sido derrotado');
    expect(summary.textContent).toContain('Carta de Servicio Comunitario: Descarrilamiento');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('rejects invalid victory points inside the modal without saving or closing', async () => {
    const run = run004();
    run.scenarios.scenario1.reputationCalculator = calculator(3);
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const input = required(
      dialog,
      '[data-role="victory-points"][data-scenario="scenario1"]',
    ) as HTMLInputElement;
    input.value = '1.5';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() =>
      expect(
        required(
          dialog,
          '[data-role="scenario-success-message"] [data-role="success-blocked"]',
        ).textContent,
      ).toBe('Los puntos de Victoria deben ser un entero igual o mayor que 0.'),
    );
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.reputationCalculator).toEqual(
      calculator(3),
    );
    expect(required(element, '[data-role="reputation-track"]').dataset.value).toBe('0');
  });

  it('does not emit milestone dialogs on load or tab synchronization', async () => {
    const tabSync = createTabSync();
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(9) },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository, tabSync);
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();

    const external = structuredClone(run);
    external.scenarios.scenario1.reputationCalculator = calculator(13);
    await repository.put(external);
    tabSync.listener();
    await vi.waitFor(() =>
      expect(required(element, '[data-role="reputation-track"]').dataset.value).toBe('13'),
    );
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();
  });

  it('renders read-only Spanish summaries for successful scenarios without inline option controls', async () => {
    const run = run004({
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          reputationCalculator: {
            ...calculator(7),
            noMinionsInPlay: true,
            noHeroDefeated: true,
          },
          communityServiceCard: '1',
        },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: {
          status: 'SUCCESSFUL',
          reputationCalculator: { ...calculator(2), noMinionsInPlay: true },
          wakingNightmareCount: 2,
        },
        scenario4: {
          status: 'SUCCESSFUL',
          lastOnesStanding: ['Electro', 'Buitre'],
        },
        scenario5: { status: 'SUCCESSFUL', finalReputationScore: 17 },
      },
    });
    const { element } = await mountRun(run);

    expectNoInlineOptionControls(element);
    const first = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="scenario-options-summary"]',
    );
    expect(first.textContent).toContain('Puntos de Victoria: 7');
    expect(first.textContent).toContain('No hay Esbirros en juego');
    expect(first.textContent).toContain('Ningún Superhéroe ha sido derrotado');
    expect(first.textContent).not.toContain('No hay Planes secundarios en juego');
    expect(first.textContent).toContain('Total de reputación: 9');
    expect(first.textContent).toContain('Carta de Servicio Comunitario: Atraco en un callejón');
    expect(first.querySelector('input, select, textarea, button')).toBeNull();

    const second = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario2"] [data-role="scenario-options-summary"]',
    );
    expect(second.textContent).toContain('Puntos de Victoria: 0');
    expect(second.textContent).toContain('Condiciones de reputación: Ninguna');
    expect(second.textContent).toContain('Total de reputación: 0');
    expect(second.textContent).toContain('Carta de Servicio Comunitario: Sin carta');
    expect(second.querySelector('input, select, textarea, button')).toBeNull();

    const third = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario3"] [data-role="scenario-options-summary"]',
    );
    expect(third.textContent).toContain('Total de reputación: 3');
    expect(third.textContent).toContain('Pesadilla viviente: 2');
    expect(third.textContent).toContain('No hay Esbirros en juego');
    expect(third.querySelector('input, select, textarea, button')).toBeNull();

    const fourth = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="scenario-options-summary"]',
    );
    expect(fourth.textContent).toContain('Últimos en pie: Electro, Buitre');
    expect(fourth.textContent).toMatch(/Amenaza en «La luz al final del túnel»: (2|—)/);
    expect(fourth.querySelector('input, select, textarea, button')).toBeNull();

    const fifth = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario5"] [data-role="scenario-options-summary"]',
    );
    expect(fifth.textContent).toContain('Puntuación de reputación final: 17');
    expect(fifth.textContent).toContain('Últimos en pie: Electro, Buitre');
    expect(fifth.querySelector('input, select, textarea, button')).toBeNull();
  });
});

describe('campaign 004 scenario assets and frontier controls', () => {
  it('offers only available community cards in the modal, diverts random selection to the draft and clears it', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', communityServiceCard: '2' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="community-service"]')).toBeNull();
    expect(element.querySelector('[data-action="community-random"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"][data-scenario="scenario1"]')).toBeNull();
    const scenario2Row = required(element, '[data-role="scenario-row"][data-scenario="scenario2"]');
    expect(scenario2Row.querySelector('[data-role="scenario-options-summary"]')).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario2');
    const select = required(
      dialog,
      '[data-role="community-service"][data-scenario="scenario2"]',
    ) as HTMLSelectElement;
    expect(Array.from(select.options).map((option) => option.value)).toEqual([
      '',
      '1',
      '3',
      '4',
      '5',
    ]);
    expect(select.options[0].textContent).toBe('Sin carta');
    expect(Array.from(select.options).map((option) => option.textContent)).toContain(
      'Atraco en un callejón',
    );
    expect(Array.from(select.options).map((option) => option.textContent)).not.toContain(
      'Gato subido a un árbol',
    );

    const random = required(
      dialog,
      '[data-action="community-random"][data-scenario="scenario2"]',
    ) as HTMLButtonElement;
    expect(random.disabled).toBe(false);
    random.click();
    expect(put).not.toHaveBeenCalled();
    const afterRandom = required(
      dialog,
      '[data-role="community-service"][data-scenario="scenario2"]',
    ) as HTMLSelectElement;
    expect(afterRandom.value).toBe('1');

    afterRandom.value = '';
    afterRandom.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    const afterClear = required(
      dialog,
      '[data-role="community-service"][data-scenario="scenario2"]',
    ) as HTMLSelectElement;
    expect(afterClear.value).toBe('');
    cancelSuccessDialog();
    expect((await repository.get(RUN_ID))?.scenarios.scenario2).not.toHaveProperty(
      'communityServiceCard',
    );

    const scenario1Row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const summary = required(scenario1Row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain(
      'Carta de Servicio Comunitario: Gato subido a un árbol',
    );
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('edits Nightmare, villains and the final score inside each modal and keeps derived values in the next scenario modal', async () => {
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(1) },
        scenario2: { status: 'SUCCESSFUL', reputationCalculator: calculator(12) },
        scenario3: { status: 'CURRENT', wakingNightmareCount: 2 },
        scenario4: { status: 'PENDING', lastOnesStanding: [] },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);
    expectNoInlineOptionControls(element);

    const scenario3Dialog = openSuccessDialog(element, 'scenario3');
    const nightmare = required(
      scenario3Dialog,
      '[data-role="waking-nightmare"]',
    ) as HTMLInputElement;
    expect(nightmare.value).toBe('2');
    nightmare.value = '3';
    nightmare.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    expect(
      (required(scenario3Dialog, '[data-role="waking-nightmare"]') as HTMLInputElement).value,
    ).toBe('3');
    required(scenario3Dialog, '[data-action="nightmare-increment"]').click();
    expect(
      (required(scenario3Dialog, '[data-role="waking-nightmare"]') as HTMLInputElement).value,
    ).toBe('4');
    required(scenario3Dialog, '[data-action="nightmare-decrement"]').click();
    expect(
      (required(scenario3Dialog, '[data-role="waking-nightmare"]') as HTMLInputElement).value,
    ).toBe('3');
    expect(put).not.toHaveBeenCalled();
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario3.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario3.wakingNightmareCount).toBe(3);
      expect(stored?.scenarios.scenario4.status).toBe('CURRENT');
    });
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const scenario3Summary = required(
      required(element, '[data-role="scenario-row"][data-scenario="scenario3"]'),
      '[data-role="scenario-options-summary"]',
    );
    expect(scenario3Summary.textContent).toContain('Pesadilla viviente: 3');

    const scenario4Dialog = openSuccessDialog(element, 'scenario4');
    expect(
      required(scenario4Dialog, '[data-role="light-at-end-threat"]').textContent,
    ).toBe('Amenaza en «La luz al final del túnel»: 3');
    expect(
      required(scenario4Dialog, '[data-role="last-ones-standing"]').textContent,
    ).not.toContain('Electro');
    const villainSelect = required(
      scenario4Dialog,
      '[data-role="villain-select"]',
    ) as HTMLSelectElement;
    villainSelect.value = 'Electro';
    required(scenario4Dialog, '[data-action="add-villain"]').click();
    expect(put).toHaveBeenCalledTimes(1);
    const afterAdd = required(scenario4Dialog, '[data-role="last-ones-standing"]');
    expect(afterAdd.textContent).toContain('Electro');
    expect(
      afterAdd.querySelector('[data-action="remove-villain"][data-villain="Electro"]'),
    ).not.toBeNull();
    const refreshedSelect = required(
      scenario4Dialog,
      '[data-role="villain-select"]',
    ) as HTMLSelectElement;
    expect(Array.from(refreshedSelect.options).map((option) => option.value)).not.toContain(
      'Electro',
    );
    refreshedSelect.value = 'Buitre';
    required(scenario4Dialog, '[data-action="add-villain"]').click();
    expect(put).toHaveBeenCalledTimes(1);
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario4.lastOnesStanding).toEqual(['Electro', 'Buitre']);
      expect(stored?.scenarios.scenario5.status).toBe('CURRENT');
    });
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(2));
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const beforeScenario5 = await repository.get(RUN_ID);
    expect(beforeScenario5?.scenarios.scenario5).not.toHaveProperty('finalReputationScore');

    const scenario5Dialog = openSuccessDialog(element, 'scenario5');
    expect(
      required(scenario5Dialog, '[data-role="inherited-villains"]').textContent,
    ).toBe('Últimos en pie: Electro, Buitre');
    const finalScore = required(
      scenario5Dialog,
      '[data-role="final-reputation-score"]',
    ) as HTMLInputElement;
    expect(finalScore.min).toBe('0');
    expect(finalScore.max).toBe('25');
    expect(finalScore.value).toBe('13');
    finalScore.value = '17';
    finalScore.dispatchEvent(new Event('change', { bubbles: true }));
    expect(
      (
        required(
          scenario5Dialog,
          '[data-role="final-reputation-score"]',
        ) as HTMLInputElement
      ).value,
    ).toBe('17');
    required(scenario5Dialog, '[data-action="clear-final-score"]').click();
    expect(
      (
        required(
          scenario5Dialog,
          '[data-role="final-reputation-score"]',
        ) as HTMLInputElement
      ).value,
    ).toBe('13');
    expect(put).toHaveBeenCalledTimes(2);
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.scenarios.scenario5.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario5.finalReputationScore).toBe(13);
    });
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(3));
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const scenario5Summary = required(
      required(element, '[data-role="scenario-row"][data-scenario="scenario5"]'),
      '[data-role="scenario-options-summary"]',
    );
    expect(scenario5Summary.textContent).toContain('Puntuación de reputación final: 13');
    expect(scenario5Summary.textContent).toContain('Últimos en pie: Electro, Buitre');
    expect(scenario5Summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('persists an edited final reputation score confirmed inside the Scenario 5 modal', async () => {
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: ['Electro'] },
        scenario5: { status: 'CURRENT' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario5');
    const input = required(
      dialog,
      '[data-role="final-reputation-score"]',
    ) as HTMLInputElement;
    expect(input.value).toBe('0');
    input.value = '17';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.scenarios.scenario5.finalReputationScore).toBe(17);
      expect(stored?.scenarios.scenario4.lastOnesStanding).toEqual(['Electro']);
    });
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const summary = required(
      required(element, '[data-role="scenario-row"][data-scenario="scenario5"]'),
      '[data-role="scenario-options-summary"]',
    );
    expect(summary.textContent).toContain('Puntuación de reputación final: 17');
    expect(summary.textContent).toContain('Últimos en pie: Electro');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('resets only the last success, clears later current data and offers Empezar', async () => {
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(9), communityServiceCard: '1', endingHp: { 1: 10 } },
        scenario2: { status: 'CURRENT', reputationCalculator: calculator(4), communityServiceCard: '2' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element, deps } = await mountRun(run, repository);
    expect(element.querySelector('[data-action="reset-scenario"][data-scenario="scenario2"]')).toBeNull();

    const modal = openSuccessDialog(element, 'scenario2');
    expect(modal.querySelector('[data-role="scenario-success-options"] [data-action="reset-scenario"]')).toBeNull();
    expect(modal.querySelector('[data-role="scenario-success-options"] [data-action="start-scenario"]')).toBeNull();
    cancelSuccessDialog();

    required(element, '[data-action="reset-scenario"][data-scenario="scenario1"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('PENDING'));
    expect(deps.confirm).toHaveBeenCalled();
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario2.status).toBe('PENDING');
    expect(stored?.scenarios.scenario1.reputationCalculator).toEqual(calculator(0));
    expect(stored?.scenarios.scenario1.endingHp).toBeUndefined();
    expect(stored?.scenarios.scenario2).not.toHaveProperty('communityServiceCard');
    expect(required(element, '[data-role="reputation-track"]').dataset.value).toBe('0');
    expect(required(document.body, '[data-role="milestone-dialog"]')).toBeTruthy();
    expectNoInlineOptionControls(element);

    required(element, '[data-action="start-scenario"][data-scenario="scenario1"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT'));
  });

  it('clears the final score before a Normal retry starts', async () => {
    const run = run004({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'FAILED', finalReputationScore: 9 },
    } });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="retry-scenario"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.scenarios.scenario5.status).toBe('CURRENT'));
    expect((await repository.get(RUN_ID))?.scenarios.scenario5).not.toHaveProperty('finalReputationScore');
  });
});

describe('campaign 004 player assets, Osborn Tech and S.H.I.E.L.D. Tech', () => {
  it('edits unlocked text assets and clears them with a reversal warning', async () => {
    const run = run004({
      playerCount: 2,
      players: players(2),
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(17) },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);
    const aspect = required(element, '[data-role="advantage-aspect"][data-player="1"]') as HTMLInputElement;
    const planning = required(element, '[data-role="planning-ahead"][data-player="1"]') as HTMLInputElement;
    expect(aspect.disabled).toBe(false);
    expect(planning.disabled).toBe(false);
    expect(aspect.maxLength).toBe(50);

    aspect.value = 'Carta de aspecto';
    aspect.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.players[0].advantageAspectCard).toBe('Carta de aspecto'));
    const currentPlanning = required(element, '[data-role="planning-ahead"][data-player="1"]') as HTMLInputElement;
    currentPlanning.value = 'Carta planificada';
    currentPlanning.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.players[0].planningAheadCard).toBe('Carta planificada'));

    required(element, '[data-action="reset-scenario"][data-scenario="scenario1"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.players[0].advantageAspectCard).toBeUndefined());
    expect((await repository.get(RUN_ID))?.players[0].planningAheadCard).toBeUndefined();
    expect(required(document.body, '[data-role="milestone-dialog"]').textContent).toContain('Aspecto de ventaja');
  });

  it('keeps Osborn recording ordered and writes only when the candidate is confirmed', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const run = run004({
      osbornTechAdded: ['1'],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(13) },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);
    expect(required(element, '[data-role="osborn-pending"]').textContent).toContain('13');

    required(element, '[data-action="osborn-random"]').click();
    expect(put).not.toHaveBeenCalled();
    expect(required(element, '[data-role="osborn-candidate"]').textContent).toContain('Botas iónicas');
    required(element, '[data-action="osborn-record"]').click();
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect((await repository.get(RUN_ID))?.osbornTechAdded).toEqual(['1', '2']);
  });

  it('deals three offers per player, excludes chosen cards and keeps rerolls ephemeral', async () => {
    const run = run004({
      playerCount: 2,
      players: players(2),
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(1) },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);
    expect(required(element, '[data-role="shield-tech-heading"]').textContent).toContain('Tecnologías de S.H.I.E.L.D.');
    expect(element.querySelectorAll('[data-action="shield-choose"][data-player="1"]')).toHaveLength(3);
    expect(element.querySelectorAll('[data-action="shield-choose"][data-player="2"]')).toHaveLength(0);
    expect(required(element, '[data-role="shield-tech-badge"][data-player="2"]')).toBeTruthy();

    required(element, '[data-action="shield-reroll"]').click();
    expect(put).not.toHaveBeenCalled();
    expect(element.querySelectorAll('[data-action="shield-choose"][data-player="1"]')).toHaveLength(3);
    const chosen = required(element, '[data-action="shield-choose"][data-player="1"]');
    const cardId = chosen.dataset.card;
    chosen.click();
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect((await repository.get(RUN_ID))?.players[0].shieldTech).toEqual({ cardId, isUpgraded: false });
    await vi.waitFor(() => {
      expect(element.querySelectorAll('[data-action="shield-choose"][data-player="2"]')).toHaveLength(3);
    });
    expect(element.querySelector(`[data-action="shield-choose"][data-player="2"][data-card="${cardId}"]`)).toBeNull();

    required(element, '[data-action="shield-decline"][data-player="2"]').click();
    expect(put).toHaveBeenCalledTimes(1);
    expect((await repository.get(RUN_ID))?.players[1].shieldTech).toBeUndefined();
    expect(element.querySelectorAll('[data-action="shield-choose"]')).toHaveLength(0);

    const reloadedRun = await repository.get(RUN_ID);
    if (reloadedRun === undefined) throw new Error('Reloaded run is missing');
    const reloaded = await mountRun(reloadedRun);
    expect(required(reloaded.element, '[data-role="shield-tech-badge"][data-player="2"]')).toBeTruthy();
    expect(reloaded.element.querySelectorAll('[data-action="shield-choose"][data-player="2"]')).toHaveLength(3);
  });

  it('writes MEJORADO at level 13 and keeps terminal stored cards read-only', async () => {
    const run = run004({ scenarios: {
      scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(13) },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    } });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);
    required(element, '[data-action="shield-choose"][data-player="1"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.players[0].shieldTech?.isUpgraded).toBe(true));
    expect(required(element, '[data-role="shield-tech-card"]').textContent).toContain('MEJORADO');

    const terminal = run004({ status: 'COMPLETED', endDate: TODAY });
    terminal.players[0].shieldTech = { cardId: '2', isUpgraded: true };
    terminal.scenarios.scenario1 = { status: 'SUCCESSFUL', reputationCalculator: calculator(13) };
    const terminalView = await mountRun(terminal);
    expect(required(terminalView.element, '[data-role="shield-tech-card"]').textContent).toContain('MEJORADO');
    expect(terminalView.element.querySelector('[data-action="shield-choose"]')).toBeNull();
    expect(terminalView.element.querySelector('[data-action="shield-reroll"]')).toBeNull();
  });

  it('offers no assistant below level 1 and keeps all terminal campaign controls read-only', async () => {
    const run = run004({ status: 'COMPLETED', endDate: TODAY, scenarios: {
      scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(0) },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL', wakingNightmareCount: 2 },
      scenario4: { status: 'SUCCESSFUL', lastOnesStanding: ['Electro'] },
      scenario5: { status: 'SUCCESSFUL', finalReputationScore: 0 },
    } });
    const { element } = await mountRun(run);
    expect(element.querySelector('[data-role="reputation-track"]')).not.toBeNull();
    expect(element.querySelector('[data-action="shield-choose"]')).toBeNull();
    expect(element.querySelector('[data-role="shield-tech-badge"]')).toBeNull();
    expectNoInlineOptionControls(element);
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(element.querySelector('[data-action="reset-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="start-scenario"]')).toBeNull();

    const scenario3Summary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario3"] [data-role="scenario-options-summary"]',
    );
    expect(scenario3Summary.textContent).toContain('Pesadilla viviente: 2');
    expect(scenario3Summary.querySelector('input, select, textarea, button')).toBeNull();
    const scenario4Summary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="scenario-options-summary"]',
    );
    expect(scenario4Summary.textContent).toContain('Últimos en pie: Electro');
    expect(scenario4Summary.querySelector('input, select, textarea, button')).toBeNull();
    const scenario5Summary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario5"] [data-role="scenario-options-summary"]',
    );
    expect(scenario5Summary.textContent).toContain('Puntuación de reputación final: 0');
    expect(scenario5Summary.textContent).toContain('Últimos en pie: Electro');
    expect(scenario5Summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('keeps the previous state and opens no milestone dialog when a result save fails', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run004();
    run.scenarios.scenario1.reputationCalculator = calculator(9);
    const repository = new FailingRepository([run]);
    const { element, deps } = await mountRun(run, repository);
    openSuccessDialog(element, 'scenario1');
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.reputationCalculator).toEqual(
      calculator(9),
    );
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
  });

  it('reopens a stored S.H.I.E.L.D. choice without taking another players card', async () => {
    const run = run004({
      playerCount: 2,
      players: players(2),
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(1) },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.players[0].shieldTech = { cardId: '1', isUpgraded: false };
    run.players[1].shieldTech = { cardId: '2', isUpgraded: false };
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="shield-edit"][data-player="1"]').click();
    expect(element.querySelectorAll('[data-action="shield-choose"][data-player="1"]')).toHaveLength(3);
    expect(element.querySelector('[data-action="shield-choose"][data-player="1"][data-card="2"]')).toBeNull();
    const alternative = Array.from(
      element.querySelectorAll<HTMLButtonElement>('[data-action="shield-choose"][data-player="1"]'),
    ).find((button) => button.dataset.card !== '1');
    if (alternative === undefined) throw new Error('No alternative S.H.I.E.L.D. offer found');
    const newCard = alternative.dataset.card;
    alternative.click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].shieldTech).toEqual({ cardId: newCard, isUpgraded: false });
    });
    expect((await repository.get(RUN_ID))?.players[1].shieldTech).toEqual({ cardId: '2', isUpgraded: false });
  });

  it('does not show a S.H.I.E.L.D. choice as saved when persistence fails', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run004();
    run.scenarios.scenario1 = { status: 'SUCCESSFUL', reputationCalculator: calculator(1) };
    const repository = new FailingRepository([run]);
    const { element, deps } = await mountRun(run, repository);
    required(element, '[data-action="shield-choose"][data-player="1"]').click();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.players[0].shieldTech).toBeUndefined();
  });

  it('preserves campaign 004 data and re-enables controls after campaign reopen', async () => {
    const run = run004({
      status: 'COMPLETED',
      endDate: TODAY,
      osbornTechAdded: ['1'],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(13) },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL', wakingNightmareCount: 2 },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: ['Electro'] },
        scenario5: { status: 'SUCCESSFUL', finalReputationScore: 13 },
      },
    });
    run.players[0].shieldTech = { cardId: '1', isUpgraded: true };
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="reopen"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.status).toBe('IN_PROGRESS'));
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario5.status).toBe('CURRENT');
    expect(stored?.scenarios.scenario5.finalReputationScore).toBe(13);
    expect(stored?.scenarios.scenario3.wakingNightmareCount).toBe(2);
    expect(stored?.scenarios.scenario4.lastOnesStanding).toEqual(['Electro']);
    expect(stored?.players[0].shieldTech).toEqual({ cardId: '1', isUpgraded: true });
    expect(stored?.osbornTechAdded).toEqual(['1']);
    expect(required(element, '[data-role="reputation-track"]').dataset.value).toBe('13');
    expect(element.querySelector('[data-role="final-reputation-score"]')).toBeNull();
    await vi.waitFor(() =>
      expect(element.querySelector('[data-action="succeed"][data-scenario="scenario5"]')).not.toBeNull(),
    );
    const dialog = openSuccessDialog(element, 'scenario5');
    const finalScore = required(
      dialog,
      '[data-role="final-reputation-score"]',
    ) as HTMLInputElement;
    expect(finalScore.value).toBe('13');
    expect(finalScore.disabled).toBe(false);
    expect(required(dialog, '[data-role="inherited-villains"]').textContent).toContain('Electro');
    cancelSuccessDialog();
  });
});
