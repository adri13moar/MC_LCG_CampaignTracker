import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createCampaign008Section } from './campaign-008-section';

function run008(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  const run = makeValidRun({
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
}

function setup(run: CampaignRun) {
  void run;
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign008Section({ save, notify, confirm, random: () => 0 });
  return { section, save, notify, confirm };
}

function mountScenario(section: ReturnType<typeof setup>['section'], run: CampaignRun, key: string, readOnly = false) {
  const row = document.createElement('li');
  document.body.append(row);
  section.appendScenarioControls(row, run, key, readOnly);
  return row;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 008 section', () => {
  it('renders the evidence slot, secrets matrix and three grids', () => {
    const run = run008();
    const { section } = setup(run);
    section.render(run, false);

    expect(section.element.querySelector('[data-action="reveal-evidence"]')).not.toBeNull();
    expect(section.element.querySelectorAll('[data-role="secret"]')).toHaveLength(12);
    expect(section.element.querySelectorAll('[data-role="deduction-grid"]')).toHaveLength(3);
    expect(section.element.querySelectorAll('[data-role="deduction-row"]')).toHaveLength(27);
    expect(section.element.textContent).toContain('El topo permanece oculto.');
  });

  it('reveals evidence from the pool and updates the grid', async () => {
    const run = run008();
    const { section, save } = setup(run);
    section.render(run, false);

    section.element.querySelector<HTMLButtonElement>('[data-action="reveal-evidence"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0];
    expect(saved.revealedEvidenceScenarios1To4?.[1]).toBe('EVD-002');
    expect(saved.moleRevealed).toBe(false);

    section.render(saved, false);
    expect(section.element.textContent).toContain('Teléfono pinchado');
    expect(
      section.element.querySelector('[data-role="deduction-row"][data-row="MED-006"]')?.getAttribute('data-eliminated'),
    ).toBe('true');
  });

  it('clamps a secret and persists it', async () => {
    const run = run008();
    const { section, save } = setup(run);
    section.render(run, false);

    const input = section.element.querySelector<HTMLInputElement>(
      '[data-role="secret"][data-director="medicalDirector"][data-scenario="1"]',
    );
    input!.value = '9';
    input!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].remainingSecrets?.[1]?.medicalDirector).toBe(3);
  });

  it('requires the scenario fields and the mole accusation', async () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });
    const { section, confirm, save } = setup(run);

    const third = mountScenario(section, run, 'scenario3');
    expect(third.querySelector('[data-role="success-blocked"]')?.textContent).toContain('Adaptoide');
    third.querySelector<HTMLInputElement>('[data-role="adaptoid-upgrade"]')!.click();

    const fourth = mountScenario(section, run, 'scenario4');
    expect(fourth.querySelector('[data-role="success-blocked"]')?.textContent).toContain('Thunderbolts');
    fourth.querySelector<HTMLInputElement>('[data-role="no-surviving-thunderbolts"]')!.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalled());

    const fifth = mountScenario(section, run, 'scenario5');
    const guessed = fifth.querySelector<HTMLSelectElement>('[data-role="guessed-mole"]');
    guessed!.value = 'true';
    guessed!.dispatchEvent(new Event('change'));
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
  });

  it('reveals the mole on a negative accusation', async () => {
    const run = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT', guessedMole: null },
    } });
    const { section, save } = setup(run);
    section.render(run, false);
    const row = mountScenario(section, run, 'scenario5');

    const guessed = row.querySelector<HTMLSelectElement>('[data-role="guessed-mole"]');
    guessed!.value = 'false';
    guessed!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].moleRevealed).toBe(true);
  });

  it('renders the complete inconsistency message when every row is eliminated', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT', guessedMole: null, assignedEvidence: [] },
      },
    });
    run.revealedEvidenceScenarios1To4 = { 1: 'EVD-001', 2: 'EVD-002', 3: 'EVD-003', 4: 'EVD-004' };
    run.scenarios.scenario5.assignedEvidence = ['EVD-005', 'EVD-006', 'EVD-007', 'EVD-008', 'EVD-009'];
    const { section } = setup(run);
    section.render(run, false);
    expect(section.element.textContent).toContain('Inconsistencia completa');
  });
});
