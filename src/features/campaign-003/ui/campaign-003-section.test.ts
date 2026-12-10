import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createCampaign003Section } from './campaign-003-section';

function run003(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '003',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'CURRENT' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function setup(run: CampaignRun) {
  void run;
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign003Section({ save, confirm, notify });
  return { section, save, notify, confirm };
}

function mountScenario(
  section: ReturnType<typeof setup>['section'],
  run: CampaignRun,
  key: string,
  readOnly = false,
): HTMLElement {
  const row = document.createElement('li');
  document.body.append(row);
  section.appendScenarioControls(row, run, key, readOnly);
  return row;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 003 narrative controls', () => {
  it('renders the flags grouped under their scenario with the source labels', () => {
    const run = run003();
    const { section } = setup(run);

    const first = mountScenario(section, run, 'scenario1');
    expect(first.textContent).toContain('Cosmo añadido a la reserva');
    expect(first.textContent).toContain('Violación de seguridad añadida a la reserva');
    expect(first.querySelectorAll('[data-role="campaign-003-flag"]')).toHaveLength(2);

    const second = mountScenario(section, run, 'scenario2');
    expect(second.textContent).toContain('Shawarma añadido a la reserva');
    expect(second.textContent).toContain('Cisne Negro añadido a la reserva');
    expect(second.textContent).toContain('Torre de los Vengadores dañada');
    expect(second.querySelectorAll('[data-role="campaign-003-flag"]')).toHaveLength(3);

    const fifth = mountScenario(section, run, 'scenario5');
    expect(fifth.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
  });

  it('renders absent flags unchecked and stores an explicit boolean on toggle', async () => {
    const run = run003();
    const { section, save } = setup(run);
    const row = mountScenario(section, run, 'scenario1');

    const checkbox = row.querySelector<HTMLInputElement>(
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(checkbox?.checked).toBe(false);
    expect(checkbox?.disabled).toBe(false);

    if (checkbox) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
  });

  it('locks pending and failed scenarios but keeps their stored values', () => {
    const run = run003({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'FAILED', hasShawarmaBeenAdded: true },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section } = setup(run);

    const failed = mountScenario(section, run, 'scenario2');
    const checkbox = failed.querySelector<HTMLInputElement>('[data-role="campaign-003-flag"]');
    expect(checkbox?.disabled).toBe(true);
    expect(checkbox?.checked).toBe(true);

    const pending = mountScenario(section, run, 'scenario4');
    expect(
      pending.querySelector<HTMLInputElement>('[data-role="campaign-003-flag"]')?.disabled,
    ).toBe(true);
  });

  it('keeps successful flags editable in terminal runs', () => {
    for (const status of ['COMPLETED', 'ABANDONED'] as const) {
      const run = run003({ status, endDate: '2026-12-10' });
      const { section } = setup(run);
      const row = mountScenario(section, run, 'scenario1', true);
      const checkbox = row.querySelector<HTMLInputElement>('[data-role="campaign-003-flag"]');

      expect(checkbox?.disabled).toBe(false);
    }
  });

  it('serializes rapid toggles and builds each from the latest saved run', async () => {
    const run = run003();
    const saves: CampaignRun[] = [];
    const resolvers: Array<() => void> = [];
    const save = vi.fn((next: CampaignRun) => {
      saves.push(next);
      return new Promise<boolean>((resolve) => {
        resolvers.push(() => resolve(true));
      });
    });
    const section = createCampaign003Section({ save, confirm: () => true, notify: vi.fn() });
    const row = mountScenario(section, run, 'scenario1');

    const checkboxes = row.querySelectorAll<HTMLInputElement>('[data-role="campaign-003-flag"]');
    checkboxes[0].checked = true;
    checkboxes[0].dispatchEvent(new Event('change'));
    checkboxes[1].checked = true;
    checkboxes[1].dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0]();
    await vi.waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1].scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    expect(saves[1].scenarios.scenario1.hasSecurityBreachBeenAdded).toBe(true);
  });

  it('builds a queued reopen from the latest saved flag state', async () => {
    const run = run003();
    const saves: CampaignRun[] = [];
    const resolvers: Array<() => void> = [];
    const save = vi.fn((next: CampaignRun) => {
      saves.push(next);
      return new Promise<boolean>((resolve) => {
        resolvers.push(() => resolve(true));
      });
    });
    const section = createCampaign003Section({ save, confirm: () => true, notify: vi.fn() });
    const row = mountScenario(section, run, 'scenario2');

    const checkbox = row.querySelector<HTMLInputElement>(
      '[data-role="campaign-003-flag"][data-field="hasShawarmaBeenAdded"]',
    );
    if (checkbox) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
    }
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0]();
    await vi.waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1].scenarios.scenario2.status).toBe('CURRENT');
    expect(saves[1].scenarios.scenario2.hasShawarmaBeenAdded).toBe(true);
  });

  it('drops queued toggles after a failed save', async () => {
    const run = run003();
    const saves: CampaignRun[] = [];
    const resolvers: Array<(saved: boolean) => void> = [];
    const save = vi.fn((next: CampaignRun) => {
      saves.push(next);
      return new Promise<boolean>((resolve) => {
        resolvers.push(resolve);
      });
    });
    const section = createCampaign003Section({ save, confirm: () => true, notify: vi.fn() });
    const row = mountScenario(section, run, 'scenario1');

    const checkboxes = row.querySelectorAll<HTMLInputElement>('[data-role="campaign-003-flag"]');
    checkboxes[0].checked = true;
    checkboxes[0].dispatchEvent(new Event('change'));
    checkboxes[1].checked = true;
    checkboxes[1].dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0](false);
    await Promise.resolve();
    await Promise.resolve();
    expect(saves).toHaveLength(1);
  });

  it('offers reopen only for the last successful scenario and confirms both actions', async () => {
    const run = run003();
    const { section, confirm, save } = setup(run);

    const last = mountScenario(section, run, 'scenario2');
    expect(last.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    last.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario2.status).toBe('CURRENT');

    const earlier = mountScenario(section, run, 'scenario1');
    expect(earlier.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(earlier.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('does not reopen or revert when the confirmation is declined', async () => {
    const run = run003();
    const { section, confirm, save } = setup(run);
    confirm.mockReturnValue(false);

    const row = mountScenario(section, run, 'scenario2');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();

    await Promise.resolve();
    expect(save).not.toHaveBeenCalled();
  });
});
