import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun, HeroAspect, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';
import {
  cancelSuccessDialog,
  clickSucceedAndConfirm,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-11-23';
const RUN_ID = '001-SMPP-LEADERSHIP-001';
const ADAM_RUN_ID = '001-ADWA-MULTIASPECT-001';
const SPIDERWOMAN_RUN_ID = '001-SPWO-MULTIASPECT-001';
let mounted: HTMLElement | null = null;

const ASPECT_OPTION_VALUES = ['LEADERSHIP', 'JUSTICE', 'PROTECTION', 'AGGRESSION', 'POOL'];
const ASPECT_OPTION_LABELS = ['Liderazgo', 'Justicia', 'Protección', 'Agresividad', 'Masacrismo'];
const EXPECTED_ASPECT_OPTIONS = ASPECT_OPTION_VALUES.map((value, index) => ({
  value,
  label: ASPECT_OPTION_LABELS[index],
}));

interface HeroRef {
  heroeId: string;
  heroeName: string;
}

const DEFAULT_HERO: HeroRef = { heroeId: 'SMPP', heroeName: 'Spider-Man' };

function campaign001Scenarios(): CampaignRun['scenarios'] {
  return {
    scenario1: { status: 'CURRENT' },
    scenario2: { status: 'PENDING' },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
}

function makeNormalPlayer(
  playerNumber: number,
  hero: HeroRef,
  aspects: readonly HeroAspect[],
  overrides: Partial<
    Omit<PlayerData, 'playerNumber' | 'heroeId' | 'heroeName' | 'aspects'>
  > = {},
): PlayerData {
  return {
    playerNumber,
    ...makeValidNormalPlayer({ heroeId: hero.heroeId, heroeName: hero.heroeName, ...overrides }),
    aspects: [...aspects],
  };
}

function makeExpertPlayer(
  playerNumber: number,
  hero: HeroRef,
  aspects: readonly HeroAspect[],
  overrides: Partial<
    Omit<PlayerData, 'playerNumber' | 'heroeId' | 'heroeName' | 'aspects'>
  > = {},
): PlayerData {
  return {
    playerNumber,
    ...makeValidExpertPlayer({ heroeId: hero.heroeId, heroeName: hero.heroeName, ...overrides }),
    aspects: [...aspects],
  };
}

function normalRun(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    players: [makeNormalPlayer(1, DEFAULT_HERO, ['LEADERSHIP'])],
    scenarios: campaign001Scenarios(),
  });
}

function normalRun002(): CampaignRun {
  return makeValidRun({
    runId: '002-HERMANDAD-001',
    campaignId: '002',
    players: [makeNormalPlayer(1, DEFAULT_HERO, ['LEADERSHIP'])],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function rewardSummaryRun001(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    players: [makeNormalPlayer(1, DEFAULT_HERO, ['LEADERSHIP'])],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function rewardSummaryRun002(): CampaignRun {
  return makeValidRun({
    runId: '002-HERMANDAD-001',
    campaignId: '002',
    players: [makeNormalPlayer(1, DEFAULT_HERO, ['LEADERSHIP'])],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function adamWarlockRun(): CampaignRun {
  return makeValidRun({
    runId: ADAM_RUN_ID,
    players: [
      makeNormalPlayer(1, { heroeId: 'ADWA', heroeName: 'Adam Warlock' }, []),
    ],
    scenarios: campaign001Scenarios(),
  });
}

function spiderwomanRun(): CampaignRun {
  return makeValidRun({
    runId: SPIDERWOMAN_RUN_ID,
    players: [
      makeNormalPlayer(
        1,
        { heroeId: 'SPWO', heroeName: 'Spiderwoman' },
        ['LEADERSHIP', 'JUSTICE'],
      ),
    ],
    scenarios: campaign001Scenarios(),
  });
}

function legacySingleAspectSpiderwomanRun(): CampaignRun {
  return makeValidRun({
    runId: SPIDERWOMAN_RUN_ID,
    players: [
      makeNormalPlayer(
        1,
        { heroeId: 'SPWO', heroeName: 'Spiderwoman' },
        ['LEADERSHIP'],
      ),
    ],
    scenarios: campaign001Scenarios(),
  });
}

function terminalMixedRun(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    status: 'COMPLETED',
    endDate: TODAY,
    playerCount: 3,
    players: [
      makeNormalPlayer(1, DEFAULT_HERO, ['LEADERSHIP']),
      makeNormalPlayer(2, { heroeId: 'ADWA', heroeName: 'Adam Warlock' }, []),
      makeNormalPlayer(
        3,
        { heroeId: 'SPWO', heroeName: 'Spiderwoman' },
        ['LEADERSHIP', 'JUSTICE'],
      ),
    ],
    scenarios: campaign001Scenarios(),
  });
}

function expertRun(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [makeExpertPlayer(1, DEFAULT_HERO, ['LEADERSHIP'])],
    scenarios: campaign001Scenarios(),
  });
}

function finalExpertRun(): CampaignRun {
  const run = expertRun();
  return {
    ...run,
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', endingHp: { 1: 10 } },
      scenario2: { status: 'SUCCESSFUL', endingHp: { 1: 9 } },
      scenario3: { status: 'SUCCESSFUL', endingHp: { 1: 8 } },
      scenario4: { status: 'SUCCESSFUL', endingHp: { 1: 7 } },
      scenario5: { status: 'CURRENT' },
    },
  };
}

function runWithCurrentScenario(
  scenarioKey: 'scenario1' | 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5',
): CampaignRun {
  const run = normalRun();
  for (const key of Object.keys(run.scenarios)) {
    run.scenarios[key] = { status: key === scenarioKey ? 'CURRENT' : 'PENDING' };
  }
  return run;
}

function expertTwoPlayerRun(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    playerCount: 2,
    players: [
      makeExpertPlayer(1, DEFAULT_HERO, ['LEADERSHIP'], { currentHp: 10 }),
      makeExpertPlayer(
        2,
        { heroeId: 'HULK', heroeName: 'Hulk' },
        ['LEADERSHIP'],
        { playerName: 'Luis', currentHp: 18 },
      ),
    ],
    scenarios: campaign001Scenarios(),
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

function createDeps(
  run: CampaignRun | undefined,
  overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {},
  repository?: RunRepository,
): RunDetailDeps {
  return {
    runId: run?.runId ?? RUN_ID,
    repository: repository ?? new InMemoryRunRepository(run === undefined ? [] : [run]),
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'La Tiranía de Cráneo Rojo',
    coverUrl: undefined,
    tabSync: createTabSync(),
    ...overrides,
  };
}

function mount(screen: { element: HTMLElement }): HTMLElement {
  document.body.append(screen.element);
  mounted = screen.element;
  return screen.element;
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function playerCards(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-role="player-card"]'));
}

function cardRegions(card: HTMLElement): { header: HTMLElement; body: HTMLElement } {
  expect(card.children).toHaveLength(2);
  const header = card.children[0] as HTMLElement;
  const body = card.children[1] as HTMLElement;
  expect(header.dataset.role).toBe('player-card-header');
  expect(body.dataset.role).toBe('player-card-body');
  return { header, body };
}

function aspectOptions(select: HTMLSelectElement): Array<{ value: string; label: string }> {
  return Array.from(select.options)
    .filter((option) => option.value !== '')
    .map((option) => ({ value: option.value, label: option.textContent ?? '' }));
}

function disabledOptionValues(select: HTMLSelectElement): string[] {
  return Array.from(select.options)
    .filter((option) => option.disabled)
    .map((option) => option.value);
}

function endingHpInput(dialog: HTMLElement, playerNumber: number): HTMLInputElement {
  return required(
    dialog,
    `[data-role="ending-hp-input"][data-player="${playerNumber}"]`,
  ) as HTMLInputElement;
}

function setEndingHp(dialog: HTMLElement, playerNumber: number, value: string): void {
  const input = endingHpInput(dialog, playerNumber);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  removeSuccessDialog();
});

describe('run detail screen', () => {
  it('loads a run, renders the themed header and five ordered scenarios', async () => {
    const screen = createRunDetailScreen(createDeps(normalRun()));
    const element = mount(screen);

    await screen.load();

    expect(element.dataset.state).toBe('ready');
    expect(element.dataset.campaign).toBe('001');
    expect(required(element, '[data-field="campaign-name"]').textContent).toBe('La Tiranía de Cráneo Rojo');
    expect(required(element, '[data-field="status"]').textContent).toBe('En curso');
    expect(
      required(element, '[data-role="run-summary"] [data-field="scenarios-completed"]').textContent,
    ).toBe('0/5');
    expect(
      Array.from(element.querySelectorAll('[data-role="scenario-row"]')).map((row) =>
        row.querySelector('[data-field="scenario-name"]')?.textContent,
      ),
    ).toEqual(['Calavera', 'Hombre Absorbente', 'Supervisor', 'Arnim Zola', 'Cráneo Rojo']);
  });

  it('shows 3/5 in the summary when three of the five stored scenarios are successful', async () => {
    const run = normalRun();
    run.scenarios = {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    };
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);

    await screen.load();

    expect(element.dataset.state).toBe('ready');
    expect(
      required(element, '[data-role="run-summary"] [data-field="scenarios-completed"]').textContent,
    ).toBe('3/5');
  });

  it('replaces a failed campaign header cover with a non-blocking placeholder', async () => {
    const campaignName = 'La Tiranía de Cráneo Rojo';
    const coverUrl = '/campaigns/001/cover.webp';
    const screen = createRunDetailScreen(
      createDeps(normalRun(), { campaignName, coverUrl }),
    );
    const element = mount(screen);

    await screen.load();

    const header = required(element, '[data-role="campaign-header"]');
    const cover = required(header, '[data-role="campaign-header-cover"]');

    cover.dispatchEvent(new Event('error'));

    expect(header.querySelector('[data-role="campaign-header-cover"]')).toBeNull();
    const placeholder = required(
      header,
      '[data-role="campaign-header-cover-placeholder"][data-field="cover-placeholder"]',
    );
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
    expect(placeholder.textContent).toBe(campaignName);
    expect(required(header, '[data-role="campaign-header-name"]').textContent).toBe(campaignName);
  });

  it('renders no return control and keeps only the status action in the action row', async () => {
    const screen = createRunDetailScreen(createDeps(normalRun()));
    const element = mount(screen);
    await screen.load();

    expect(element.querySelector('[data-action="back"]')).toBeNull();
    const actions = required(element, '[data-role="detail-actions"]');
    expect(
      Array.from(actions.querySelectorAll('[data-action]')).map((action) =>
        action.getAttribute('data-action'),
      ),
    ).toEqual(['abandon']);
    expect(actions.querySelector('[data-action="back"]')).toBeNull();
    expect(actions.textContent).not.toContain('Volver');
  });

  it('keeps only the reopen action in the action row of a terminal run', async () => {
    const completed = normalRun();
    completed.status = 'COMPLETED';
    completed.endDate = TODAY;
    const screen = createRunDetailScreen(createDeps(completed));
    const element = mount(screen);
    await screen.load();

    const actions = required(element, '[data-role="detail-actions"]');
    expect(actions.querySelector('[data-action="reopen"]')).not.toBeNull();
    expect(actions.querySelector('[data-action="back"]')).toBeNull();
    expect(element.querySelector('[data-action="back"]')).toBeNull();
  });

  it('renders a not-found state when the run was deleted', async () => {
    const screen = createRunDetailScreen(createDeps(undefined));
    const element = mount(screen);

    await screen.load();

    expect(element.dataset.state).toBe('not-found');
    expect(element.querySelector('[data-action="back"]')).toBeNull();
  });

  it('retries a failed load', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const get = vi.spyOn(repository, 'get');
    get.mockRejectedValueOnce(new Error('load failed'));
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);

    await screen.load();
    expect(element.dataset.state).toBe('error');
    expect(element.dataset.errorKind).toBe('load');
    expect(element.querySelector('[data-action="back"]')).toBeNull();

    required(element, '[data-action="retry"]').click();
    await vi.waitFor(() => expect(element.dataset.state).toBe('ready'));
  });

  it('records success and persists the advanced run', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(() => expect(put).toHaveBeenCalledOnce());

    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
  });

  it('opens the success dialog on the row button and discards edits on Cancelar and Escape', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.open).toBe(true);
    expect(put).not.toHaveBeenCalled();

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();

    const second = openSuccessDialog(element, 'scenario1');
    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
  });

  it('does not offer a success action for a pending scenario', async () => {
    const screen = createRunDetailScreen(createDeps(normalRun()));
    const element = mount(screen);
    await screen.load();

    expect(element.querySelector('[data-action="succeed"][data-scenario="scenario2"]')).toBeNull();
  });

  it('opens the campaign 001 success dialog on step 1 and advances to rewards without persisting', async () => {
    const run = normalRun();
    const repository = new InMemoryRunRepository([structuredClone(run)]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
      'Registro del escenario',
    );
    expect(dialog.querySelector('[data-role="scenario-success-rewards"]')).toBeNull();
    const next = required(dialog, '[data-action="next-step"]') as HTMLButtonElement;
    expect(next.textContent).toBe('Continuar');
    expect(put).not.toHaveBeenCalled();

    next.click();

    expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
      'Recompensas del escenario',
    );
    const rewards = required(dialog, '[data-role="scenario-success-rewards"]');
    const entries = rewards.querySelectorAll('[data-role="scenario-reward"]');
    expect(entries.length).toBeGreaterThan(0);
    expect(put).not.toHaveBeenCalled();

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(run.runId)).toEqual(run);
  });

  it('keeps the reward step with only the upgrade entry for campaign 001 Scenario 1 and Scenario 2', async () => {
    const expectedRewards = {
      scenario1: 'scenario1-tech-upgrade',
      scenario2: 'scenario2-basic-upgrade',
    } as const;

    for (const scenarioKey of ['scenario1', 'scenario2'] as const) {
      const run = runWithCurrentScenario(scenarioKey);
      const screen = createRunDetailScreen(createDeps(run));
      const element = mount(screen);
      await screen.load();

      const dialog = openSuccessDialog(element, scenarioKey);
      expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
        'Registro del escenario',
      );
      expect(dialog.querySelector('[data-role="scenario-success-rewards"]')).toBeNull();
      const next = required(dialog, '[data-action="next-step"]') as HTMLButtonElement;
      expect(next.textContent).toBe('Continuar');
      next.click();

      expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
        'Recompensas del escenario',
      );
      const rewards = required(dialog, '[data-role="scenario-success-rewards"]');
      const entries = rewards.querySelectorAll<HTMLElement>('[data-role="scenario-reward"]');
      expect(Array.from(entries, (entry) => entry.dataset.reward)).toEqual([
        expectedRewards[scenarioKey],
      ]);
      expect(dialog.querySelector('[data-action="confirm-success"]')).not.toBeNull();

      cancelSuccessDialog();
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
      element.remove();
      mounted = null;
    }
  });

  it('keeps campaign 001 Scenario 3 and Scenario 4 success dialogs single-step', async () => {
    for (const scenarioKey of ['scenario3', 'scenario4'] as const) {
      const run = runWithCurrentScenario(scenarioKey);
      const screen = createRunDetailScreen(createDeps(run));
      const element = mount(screen);
      await screen.load();

      const dialog = openSuccessDialog(element, scenarioKey);
      expect(dialog.querySelector('[data-role="scenario-success-step"]')).toBeNull();
      expect(dialog.querySelector('[data-role="scenario-success-step-heading"]')).toBeNull();
      expect(dialog.textContent).not.toContain('Recompensas del escenario');
      expect(dialog.querySelector('[data-role="scenario-success-rewards"]')).toBeNull();
      expect(dialog.querySelector('[data-action="next-step"]')).toBeNull();
      expect(dialog.querySelector('[data-action="cancel-success"]')).not.toBeNull();
      expect(dialog.querySelector('[data-action="confirm-success"]')).not.toBeNull();

      cancelSuccessDialog();
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
      element.remove();
      mounted = null;
    }
  });

  it('keeps the campaign 002 success dialog single-step without a reward region', async () => {
    const run = normalRun002();
    const repository = new InMemoryRunRepository([structuredClone(run)]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.querySelector('[data-action="confirm-success"]')).not.toBeNull();
    expect(dialog.querySelector('[data-action="next-step"]')).toBeNull();
    expect(dialog.querySelector('[data-role="scenario-success-rewards"]')).toBeNull();
    expect(dialog.querySelector('[data-role="scenario-reward"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
  });

  it('renders a read-only reward summary only on a successful campaign 001 scenario row', async () => {
    const run = rewardSummaryRun001();
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const successfulRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"]',
    );
    expect(successfulRow.dataset.status).toBe('SUCCESSFUL');
    const rewardSummary = required(
      successfulRow,
      '[data-role="scenario-rewards-summary"]',
    );
    const rewardEntries = rewardSummary.querySelectorAll(
      '[data-role="scenario-reward-summary"]',
    );
    expect(rewardEntries.length).toBeGreaterThan(0);
    expect(
      rewardSummary.querySelector('input, select, textarea, button'),
    ).toBeNull();

    const currentRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario2"]',
    );
    expect(currentRow.dataset.status).toBe('CURRENT');
    expect(currentRow.querySelector('[data-role="scenario-rewards-summary"]')).toBeNull();
    expect(currentRow.querySelector('[data-role="scenario-reward-summary"]')).toBeNull();

    const pendingRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario3"]',
    );
    expect(pendingRow.dataset.status).toBe('PENDING');
    expect(pendingRow.querySelector('[data-role="scenario-rewards-summary"]')).toBeNull();
    expect(pendingRow.querySelector('[data-role="scenario-reward-summary"]')).toBeNull();
  });

  it('renders no reward summary on a successful campaign 002 scenario row', async () => {
    const run = rewardSummaryRun002();
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const successfulRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"]',
    );
    expect(successfulRow.dataset.status).toBe('SUCCESSFUL');
    expect(successfulRow.querySelector('[data-role="scenario-rewards-summary"]')).toBeNull();
    expect(successfulRow.querySelector('[data-role="scenario-reward-summary"]')).toBeNull();
  });

  it('sets LOST when the final Expert scenario fails', async () => {
    const repository = new InMemoryRunRepository([finalExpertRun()]);
    const screen = createRunDetailScreen(createDeps(finalExpertRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.status).toBe('LOST');
    });
  });

  it('shows a save error and keeps the stored run when persistence fails', async () => {
    class FailingPutRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const repository = new FailingPutRepository([normalRun()]);
    const deps = createDeps(normalRun(), {}, repository);
    const screen = createRunDetailScreen(deps);
    const element = mount(screen);
    await screen.load();

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(() => expect(element.dataset.state).toBe('error'));
    expect(element.dataset.errorKind).toBe('save');
    expect(deps.notify).toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
  });

  it('shows current HP only in Expert and uses the hero catalog for base HP', async () => {
    const expert = createRunDetailScreen(createDeps(expertRun()));
    const expertElement = mount(expert);
    await expert.load();

    expect(required(expertElement, '[data-role="current-hp"]')).toBeTruthy();
    expect(required(expertElement, '[data-field="base-hp"]').textContent).toContain('10');

    expertElement.remove();
    mounted = null;

    const normal = createRunDetailScreen(createDeps(normalRun()));
    const normalElement = mount(normal);
    await normal.load();

    expect(normalElement.querySelector('[data-role="current-hp"]')).toBeNull();
  });

  it('renders Expert carried HP as read-only text in campaigns 001-008 without an HP input', async () => {
    const run = expertRun();
    run.players[0].currentHp = 7;
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const card = required(element, '[data-role="player-card"][data-player="1"]');
    const currentHp = required(card, '[data-role="current-hp"]');

    expect(currentHp.tagName).not.toBe('INPUT');
    expect(currentHp.textContent).toContain('HP actual');
    expect(currentHp.textContent).toContain('7');
    expect(card.querySelector('input[data-role="current-hp"]')).toBeNull();
    expect(card.querySelector('input[type="number"]')).toBeNull();
    expect(required(card, '[data-field="base-hp"]').textContent).toContain('10');
  });

  it('shows the new carried HP in the read-only Expert hero panel after confirming ending HP', async () => {
    const run = expertRun();
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    setEndingHp(dialog, 1, '8');
    confirmSuccessDialog();

    await vi.waitFor(() => {
      const currentHp = required(
        element,
        '[data-role="player-card"][data-player="1"] [data-role="current-hp"]',
      );
      expect(currentHp.textContent).toContain('8');
    });
    const currentHp = required(
      element,
      '[data-role="player-card"][data-player="1"] [data-role="current-hp"]',
    );
    expect(currentHp.tagName).not.toBe('INPUT');
    expect((await repository.get(RUN_ID))?.players[0].currentHp).toBe(8);
  });

  it('edits aspect and notes with immediate persistence', async () => {
    const run = normalRun();
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const card = required(element, '[data-role="player-card"][data-player="1"]');
    const aspect = required(
      card,
      '[data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    expect(aspect.disabled).toBe(false);
    expect(aspect.value).toBe('LEADERSHIP');
    expect(Array.from(aspect.options).map((option) => option.value)).toEqual(
      ASPECT_OPTION_VALUES,
    );
    expect(Array.from(aspect.options).map((option) => option.textContent)).toEqual(
      ASPECT_OPTION_LABELS,
    );

    aspect.value = 'JUSTICE';
    aspect.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect((await repository.get(run.runId))?.players[0].aspects).toEqual(['JUSTICE']);
    });

    const notes = required(element, '[data-role="notes"]') as HTMLTextAreaElement;
    notes.value = 'Notas de campaña';
    notes.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect((await repository.get(run.runId))?.notes).toBe('Notas de campaña');
    });
  });

  it('renders Adam Warlock without an aspect selector and shows the Multiaspecto tag', async () => {
    const run = adamWarlockRun();
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const card = required(element, '[data-role="player-card"][data-player="1"]');
    expect(card.querySelector('[data-role="aspect"]')).toBeNull();
    expect(card.querySelector('[data-role="aspect-secondary"]')).toBeNull();

    const chip = required(
      card,
      '[data-role="aspect-chip"][data-value="MULTIASPECT"]',
    );
    expect(chip.textContent?.trim()).toBe('Multiaspecto');
  });

  it('renders Spiderwoman with two aspect selects and persists a canonical distinct pair', async () => {
    const run = spiderwomanRun();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const card = required(element, '[data-role="player-card"][data-player="1"]');
    const primary = required(
      card,
      '[data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    const secondary = required(
      card,
      '[data-role="aspect-secondary"][data-player="1"]',
    ) as HTMLSelectElement;

    expect(primary.disabled).toBe(false);
    expect(secondary.disabled).toBe(false);
    expect(primary.value).toBe('LEADERSHIP');
    expect(secondary.value).toBe('JUSTICE');
    expect(aspectOptions(primary)).toEqual(EXPECTED_ASPECT_OPTIONS);
    expect(aspectOptions(secondary)).toEqual(EXPECTED_ASPECT_OPTIONS);

    primary.value = 'AGGRESSION';
    primary.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect(put).toHaveBeenCalledTimes(1);
      expect((await repository.get(run.runId))?.players[0].aspects).toEqual([
        'JUSTICE',
        'AGGRESSION',
      ]);
    });

    const updatedPrimary = required(
      element,
      '[data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    const updatedSecondary = required(
      element,
      '[data-role="aspect-secondary"][data-player="1"]',
    ) as HTMLSelectElement;
    expect(updatedPrimary.value).toBe('JUSTICE');
    expect(updatedSecondary.value).toBe('AGGRESSION');

    updatedSecondary.value = 'LEADERSHIP';
    updatedSecondary.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect(put).toHaveBeenCalledTimes(2);
      expect((await repository.get(run.runId))?.players[0].aspects).toEqual([
        'LEADERSHIP',
        'JUSTICE',
      ]);
    });
  });

  it('disables the other selector aspect on a Spiderwoman run and keeps disabled options in sync', async () => {
    const run = spiderwomanRun();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const primarySelector =
      '[data-role="player-card"][data-player="1"] [data-role="aspect"][data-player="1"]';
    const secondarySelector =
      '[data-role="player-card"][data-player="1"] [data-role="aspect-secondary"][data-player="1"]';
    const primary = required(element, primarySelector) as HTMLSelectElement;
    const secondary = required(element, secondarySelector) as HTMLSelectElement;

    expect(disabledOptionValues(primary)).toEqual(['JUSTICE']);
    expect(disabledOptionValues(secondary)).toEqual(['LEADERSHIP']);
    expect(Array.from(primary.options).map((option) => option.value)).toEqual(
      ASPECT_OPTION_VALUES,
    );
    expect(Array.from(secondary.options).map((option) => option.value)).toEqual(
      ASPECT_OPTION_VALUES,
    );

    primary.value = 'AGGRESSION';
    primary.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(async () => {
      expect(put).toHaveBeenCalledTimes(1);
      expect((await repository.get(run.runId))?.players[0].aspects).toEqual([
        'JUSTICE',
        'AGGRESSION',
      ]);
      expect((required(element, primarySelector) as HTMLSelectElement).value).toBe('JUSTICE');
    });

    const updatedPrimary = required(element, primarySelector) as HTMLSelectElement;
    const updatedSecondary = required(element, secondarySelector) as HTMLSelectElement;
    expect(updatedPrimary.value).toBe('JUSTICE');
    expect(updatedSecondary.value).toBe('AGGRESSION');
    expect(disabledOptionValues(updatedPrimary)).toEqual(['AGGRESSION']);
    expect(disabledOptionValues(updatedSecondary)).toEqual(['JUSTICE']);
  });

  it('disables the selected aspect in the secondary selector of a legacy single-aspect Spiderwoman run', async () => {
    const run = legacySingleAspectSpiderwomanRun();
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const primary = required(
      element,
      '[data-role="player-card"][data-player="1"] [data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    const secondary = required(
      element,
      '[data-role="player-card"][data-player="1"] [data-role="aspect-secondary"][data-player="1"]',
    ) as HTMLSelectElement;

    expect(primary.value).toBe('LEADERSHIP');
    expect(secondary.value).toBe('');
    expect(disabledOptionValues(primary)).toEqual([]);
    expect(disabledOptionValues(secondary)).toEqual(['LEADERSHIP']);
  });

  it('rejects a Spiderwoman duplicate aspect edit without persisting', async () => {
    const run = spiderwomanRun();
    const before = structuredClone(run);
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const deps = createDeps(run, {}, repository);
    const screen = createRunDetailScreen(deps);
    const element = mount(screen);
    await screen.load();

    const primary = required(
      element,
      '[data-role="player-card"][data-player="1"] [data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    expect(primary.value).toBe('LEADERSHIP');

    primary.value = 'JUSTICE';
    primary.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(() =>
      expect(deps.notify).toHaveBeenCalledWith('El aspecto no es válido.'),
    );
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(run.runId)).toEqual(before);
  });

  it('disables normal and Spiderwoman aspect selects in a terminal run and keeps the Adam tag', async () => {
    const run = terminalMixedRun();
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const normalCard = required(element, '[data-role="player-card"][data-player="1"]');
    const normalSelect = required(
      normalCard,
      '[data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    expect(normalSelect.disabled).toBe(true);

    const adamCard = required(element, '[data-role="player-card"][data-player="2"]');
    expect(adamCard.querySelector('[data-role="aspect"]')).toBeNull();
    expect(adamCard.querySelector('[data-role="aspect-secondary"]')).toBeNull();
    const chip = required(
      adamCard,
      '[data-role="aspect-chip"][data-value="MULTIASPECT"]',
    );
    expect(chip.textContent?.trim()).toBe('Multiaspecto');

    const spiderCard = required(element, '[data-role="player-card"][data-player="3"]');
    const primary = required(
      spiderCard,
      '[data-role="aspect"][data-player="3"]',
    ) as HTMLSelectElement;
    const secondary = required(
      spiderCard,
      '[data-role="aspect-secondary"][data-player="3"]',
    ) as HTMLSelectElement;
    expect(primary.disabled).toBe(true);
    expect(secondary.disabled).toBe(true);
  });

  it('renders terminal runs read-only with a reopen action', async () => {
    const completed = normalRun();
    completed.status = 'COMPLETED';
    completed.endDate = TODAY;
    const screen = createRunDetailScreen(createDeps(completed));
    const element = mount(screen);
    await screen.load();

    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect((required(element, '[data-role="notes"]') as HTMLTextAreaElement).disabled).toBe(true);
    expect(required(element, '[data-action="reopen"]')).toBeTruthy();
  });

  it('reloads when another tab publishes a change', async () => {
    const tabSync = createTabSync();
    const repository = new InMemoryRunRepository([normalRun()]);
    const get = vi.spyOn(repository, 'get');
    const screen = createRunDetailScreen(createDeps(normalRun(), { tabSync }, repository));
    mount(screen);
    await screen.load();

    tabSync.listener();

    await vi.waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(1));
  });

  it('stops reloading after dispose', async () => {
    const tabSync = createTabSync();
    const repository = new InMemoryRunRepository([normalRun()]);
    const get = vi.spyOn(repository, 'get');
    const screen = createRunDetailScreen(createDeps(normalRun(), { tabSync }, repository));
    mount(screen);
    await screen.load();

    screen.dispose();
    tabSync.listener();
    await Promise.resolve();

    expect(get).toHaveBeenCalledTimes(1);
  });

  it('ignores a run load that resolves after dispose', async () => {
    let resolveGet: ((run: CampaignRun | undefined) => void) | undefined;
    class DeferredGetRepository extends InMemoryRunRepository {
      override get(): Promise<CampaignRun | undefined> {
        return new Promise((resolve) => {
          resolveGet = resolve;
        });
      }
    }
    const run = normalRun();
    const repository = new DeferredGetRepository([run]);
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);

    const loading = screen.load();
    screen.dispose();
    resolveGet?.(run);
    await loading;
    await Promise.resolve();
    await Promise.resolve();

    expect(element.dataset.state).toBe('loading');
    expect(element.querySelector('[data-role="run-summary"]')).toBeNull();
  });

  it('prefills Expert ending HP from carried HP and persists clamped values in one write', async () => {
    const run = expertTwoPlayerRun();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(required(dialog, '[data-role="ending-hp-fields"]').tagName).toBe('FIELDSET');
    expect(endingHpInput(dialog, 1).value).toBe('10');
    expect(endingHpInput(dialog, 2).value).toBe('18');

    setEndingHp(dialog, 1, '7');
    setEndingHp(dialog, 2, '99');
    confirmSuccessDialog();

    await vi.waitFor(() => expect(put).toHaveBeenCalledOnce());
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(stored?.scenarios.scenario1.endingHp).toEqual({ 1: 7, 2: 18 });
    expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    expect(stored?.players.map((player) => player.currentHp)).toEqual([7, 18]);
  });

  it('discards edited Expert ending HP on Cancelar and Escape without persisting', async () => {
    const run = expertTwoPlayerRun();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const cancelledDialog = openSuccessDialog(element, 'scenario1');
    setEndingHp(cancelledDialog, 1, '4');
    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    const afterCancel = await repository.get(RUN_ID);
    expect(afterCancel?.scenarios.scenario1.status).toBe('CURRENT');
    expect(afterCancel?.scenarios.scenario1).not.toHaveProperty('endingHp');
    expect(afterCancel?.players.map((player) => player.currentHp)).toEqual([10, 18]);

    const escapedDialog = openSuccessDialog(element, 'scenario1');
    setEndingHp(escapedDialog, 2, '5');
    escapedDialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    const afterEscape = await repository.get(RUN_ID);
    expect(afterEscape?.scenarios.scenario1.status).toBe('CURRENT');
    expect(afterEscape?.scenarios.scenario1).not.toHaveProperty('endingHp');
    expect(afterEscape?.players.map((player) => player.currentHp)).toEqual([10, 18]);
  });

  it('shows the invalid HP message for empty or decimal Expert input without persisting', async () => {
    const run = expertTwoPlayerRun();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    setEndingHp(dialog, 1, '');
    confirmSuccessDialog();

    expect(put).not.toHaveBeenCalled();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(dialog.open).toBe(true);
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Los puntos de vida no son válidos.');

    setEndingHp(dialog, 1, '7');
    setEndingHp(dialog, 2, '10.5');
    confirmSuccessDialog();

    expect(put).not.toHaveBeenCalled();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(dialog.open).toBe(true);
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Los puntos de vida no son válidos.');
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
    expect(stored?.players.map((player) => player.currentHp)).toEqual([10, 18]);
  });

  it('prefills the Expert modal from preserved endingHp over carried currentHp', async () => {
    const run = expertRun();
    run.players[0].currentHp = 9;
    run.scenarios.scenario1 = { status: 'CURRENT', endingHp: { 1: 4 } };
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(endingHpInput(dialog, 1).value).toBe('4');
  });

  it('renders no Expert ending HP fieldset in a Normal modal and stores no endingHp', async () => {
    const run = normalRun();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.querySelector('[data-role="ending-hp-fields"]')).toBeNull();
    expect(dialog.querySelector('[data-role="ending-hp-input"]')).toBeNull();
    expect(dialog.textContent).not.toContain('HP al final');

    confirmSuccessDialog();
    await vi.waitFor(() => expect(put).toHaveBeenCalledOnce());
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(stored?.scenarios.scenario1).not.toHaveProperty('endingHp');
  });

  it('still renders the Expert HP fieldset on an empty-options final scenario', async () => {
    const run = finalExpertRun();
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario5');
    expect(required(dialog, '[data-role="ending-hp-fields"]').tagName).toBe('FIELDSET');
    expect(endingHpInput(dialog, 1).value).toBe('10');
  });

  it('renders scenario-card ending HP sorted by player number and omits it in Normal runs', async () => {
    const expert = expertTwoPlayerRun();
    expert.scenarios = {
      scenario1: { status: 'SUCCESSFUL', endingHp: { 2: 7, 1: 10 } },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    };
    const expertScreen = createRunDetailScreen(createDeps(expert));
    const expertElement = mount(expertScreen);
    await expertScreen.load();

    const row = required(
      expertElement,
      '[data-role="scenario-row"][data-scenario="scenario1"]',
    );
    const container = required(row, '[data-role="ending-hp"]');
    expect(container.dataset.field).toBe('ending-hp');
    expect(container.getAttribute('aria-label')).toBe('HP al final');
    expect(row.textContent).not.toContain('HP al final:');
    const chips = Array.from(
      container.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );
    expect(chips.map((chip) => chip.dataset.player)).toEqual(['1', '2']);
    expect(chips.map((chip) => chip.textContent)).toEqual(['Spider-Man: 10', 'Hulk: 7']);

    expertElement.remove();
    mounted = null;

    const normal = normalRun();
    normal.scenarios.scenario1 = { status: 'SUCCESSFUL', endingHp: { 1: 9 } };
    const normalScreen = createRunDetailScreen(createDeps(normal));
    const normalElement = mount(normalScreen);
    await normalScreen.load();

    expect(normalElement.querySelector('[data-role="ending-hp"]')).toBeNull();
    expect(normalElement.querySelector('[data-role="ending-hp-chip"]')).toBeNull();
  });

  it('renders stored ending aspect snapshots on Expert successful ending HP chips', async () => {
    const expert = expertTwoPlayerRun();
    expert.players[0].aspects = ['LEADERSHIP'];
    expert.players[1].aspects = ['LEADERSHIP'];
    expert.scenarios = {
      scenario1: {
        status: 'SUCCESSFUL',
        endingHp: { 2: 7, 1: 10 },
        endingAspects: { 1: ['JUSTICE'], 2: ['LEADERSHIP', 'JUSTICE'] },
      },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    };
    const screen = createRunDetailScreen(createDeps(expert));
    const element = mount(screen);
    await screen.load();

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    expect(row.textContent).not.toContain('HP al final:');
    const endingHp = required(row, '[data-role="ending-hp"]');
    expect(endingHp.dataset.field).toBe('ending-hp');
    expect(endingHp.getAttribute('aria-label')).toBe('HP al final');
    const chips = Array.from(
      endingHp.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );
    expect(chips.map((chip) => chip.dataset.player)).toEqual(['1', '2']);
    expect(chips.map((chip) => chip.textContent)).toEqual(['Spider-Man: 10', 'Hulk: 7']);

    expect(chips[0].dataset.value).toBe('JUSTICE');
    expect(chips[0].hasAttribute('data-split')).toBe(false);
    expect(chips[0].style.getPropertyValue('--aspect-chip-primary').trim()).toBe('');

    expect(chips[1].dataset.split).toBe('LEADERSHIP,JUSTICE');
    expect(chips[1].hasAttribute('data-value')).toBe(false);
    expect(chips[1].style.getPropertyValue('--aspect-chip-primary').trim()).toBe(
      'var(--aspect-leadership)',
    );
    expect(chips[1].style.getPropertyValue('--aspect-chip-secondary').trim()).toBe(
      'var(--aspect-justice)',
    );
  });

  it('renders legacy Expert ending HP chips with current player aspects and no repository write', async () => {
    const expert = expertTwoPlayerRun();
    expert.players[0].aspects = ['PROTECTION'];
    expert.players[1].aspects = ['AGGRESSION'];
    expert.scenarios = {
      scenario1: { status: 'SUCCESSFUL', endingHp: { 2: 7, 1: 10 } },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    };
    const before = structuredClone(expert);
    const repository = new InMemoryRunRepository([structuredClone(expert)]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(expert, {}, repository));
    const element = mount(screen);
    await screen.load();

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    expect(row.textContent).not.toContain('HP al final:');
    const endingHp = required(row, '[data-role="ending-hp"]');
    const chips = Array.from(
      endingHp.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );
    expect(chips.map((chip) => chip.dataset.player)).toEqual(['1', '2']);
    expect(chips.map((chip) => chip.textContent)).toEqual(['Spider-Man: 10', 'Hulk: 7']);
    expect(chips[0].dataset.value).toBe('PROTECTION');
    expect(chips[1].dataset.value).toBe('AGGRESSION');
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(before);
  });

  it('renders no ending HP container for non-successful Expert scenarios with stored ending data', async () => {
    const expert = expertTwoPlayerRun();
    expert.scenarios = {
      scenario1: {
        status: 'CURRENT',
        endingHp: { 1: 9 },
        endingAspects: { 1: ['JUSTICE'] },
      },
      scenario2: {
        status: 'PENDING',
        endingHp: { 1: 8 },
        endingAspects: { 1: ['JUSTICE'] },
      },
      scenario3: {
        status: 'FAILED',
        endingHp: { 1: 7 },
        endingAspects: { 1: ['JUSTICE'] },
      },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    };
    const screen = createRunDetailScreen(createDeps(expert));
    const element = mount(screen);
    await screen.load();

    for (const scenario of ['scenario1', 'scenario2', 'scenario3']) {
      const row = required(
        element,
        `[data-role="scenario-row"][data-scenario="${scenario}"]`,
      );
      expect(row.querySelector('[data-role="ending-hp"]')).toBeNull();
      expect(row.querySelector('[data-role="ending-hp-chip"]')).toBeNull();
    }
  });

  it('keeps stored Expert HP and result unchanged when saving the modal fails', async () => {
    class FailingPutRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = expertRun();
    const repository = new FailingPutRepository([run]);
    const deps = createDeps(run, {}, repository);
    const screen = createRunDetailScreen(deps);
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    setEndingHp(dialog, 1, '4');
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.state).toBe('error'));
    expect(element.dataset.errorKind).toBe('save');
    expect(deps.notify).toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
    expect(stored?.scenarios.scenario1).not.toHaveProperty('endingHp');
    expect(stored?.players[0].currentHp).toBe(10);
  });

  it('renders one player-cards frame with one card per run player in player order', async () => {
    const run = terminalMixedRun();
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);
    await screen.load();

    const frame = required(element, '[data-role="player-cards"]');
    expect(element.querySelectorAll('[data-role="player-cards"]')).toHaveLength(1);
    expect(frame.dataset.players).toBe(String(run.playerCount));
    expect(Array.from(frame.children, (child) => child.getAttribute('data-role'))).toEqual([
      'player-card',
      'player-card',
      'player-card',
    ]);
    expect(
      Array.from(frame.children, (child) => (child as HTMLElement).dataset.player),
    ).toEqual(['1', '2', '3']);
    expect(element.querySelector('[data-role="player-panel"]')).toBeNull();
    expect(element.querySelector('[data-role="player-entry"]')).toBeNull();
  });

  it('places hero name, Expert base HP and current HP in each card header', async () => {
    const screen = createRunDetailScreen(createDeps(expertTwoPlayerRun()));
    const element = mount(screen);
    await screen.load();

    const cards = playerCards(element);
    expect(cards).toHaveLength(2);
    const expected = [
      { player: '1', heroName: 'Spider-Man', baseHp: '10', currentHp: '10' },
      { player: '2', heroName: 'Hulk', baseHp: '18', currentHp: '18' },
    ];

    for (const [index, card] of cards.entries()) {
      expect(card.dataset.player).toBe(expected[index].player);
      const { header, body } = cardRegions(card);
      expect(required(header, '[data-field="hero-name"]').textContent).toBe(
        expected[index].heroName,
      );
      expect(required(header, '[data-field="base-hp"]').textContent).toContain(
        expected[index].baseHp,
      );
      const currentHp = required(header, '[data-role="current-hp"]');
      expect(currentHp.dataset.player).toBe(expected[index].player);
      expect(currentHp.textContent).toContain('HP actual');
      expect(currentHp.textContent).toContain(expected[index].currentHp);
      expect(header.querySelector('[data-role="obligation-panel"]')).toBeNull();
      expect(header.querySelector('[data-role="tech-upgrade"]')).toBeNull();
      expect(header.querySelector('[data-role="basic-upgrade"]')).toBeNull();
      expect(header.querySelector('[data-action="heal"]')).toBeNull();
      expect(body.querySelector('[data-field="hero-name"]')).toBeNull();
      expect(body.querySelector('[data-field="base-hp"]')).toBeNull();
      expect(body.querySelector('[data-role="current-hp"]')).toBeNull();
    }
  });

  it('places the hero aspect policy controls in each card header', async () => {
    const screen = createRunDetailScreen(createDeps(terminalMixedRun()));
    const element = mount(screen);
    await screen.load();

    const cards = playerCards(element);
    expect(cards).toHaveLength(3);
    const headers = cards.map((card) => cardRegions(card).header);
    const [singleHeader, multiHeader, dualHeader] = headers;

    expect(
      (required(singleHeader, '[data-role="aspect"][data-player="1"]') as HTMLSelectElement)
        .value,
    ).toBe('LEADERSHIP');
    expect(singleHeader.querySelector('[data-role="aspect-secondary"]')).toBeNull();
    expect(singleHeader.querySelector('[data-role="aspect-chip"]')).toBeNull();

    expect(multiHeader.querySelector('[data-role="aspect"]')).toBeNull();
    expect(multiHeader.querySelector('[data-role="aspect-secondary"]')).toBeNull();
    expect(
      required(multiHeader, '[data-role="aspect-chip"][data-value="MULTIASPECT"]').textContent
        ?.trim(),
    ).toBe('Multiaspecto');

    expect(
      (required(dualHeader, '[data-role="aspect"][data-player="3"]') as HTMLSelectElement).value,
    ).toBe('LEADERSHIP');
    expect(
      (required(dualHeader, '[data-role="aspect-secondary"][data-player="3"]') as HTMLSelectElement)
        .value,
    ).toBe('JUSTICE');
    expect(dualHeader.querySelector('[data-role="aspect-chip"]')).toBeNull();
  });

  it('places campaign 001 player controls in each card body rather than its header or another card', async () => {
    const screen = createRunDetailScreen(createDeps(expertTwoPlayerRun()));
    const element = mount(screen);
    await screen.load();

    const cards = playerCards(element);
    expect(cards).toHaveLength(2);
    const panels: HTMLElement[] = [];

    for (const card of cards) {
      const { header, body } = cardRegions(card);
      expect(header.querySelector('[data-role="obligation-panel"]')).toBeNull();
      expect(header.querySelector('[data-role="tech-upgrade"]')).toBeNull();
      expect(header.querySelector('[data-role="basic-upgrade"]')).toBeNull();
      expect(header.querySelector('[data-action="heal"]')).toBeNull();
      expect(header.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
      expect(header.querySelector('[data-field="obligation"]')).toBeNull();

      const bodyPanels = body.querySelectorAll<HTMLElement>(
        '[data-role="obligation-panel"]',
      );
      expect(bodyPanels).toHaveLength(1);
      const panel = bodyPanels[0];
      panels.push(panel);
      const healPanel = required(body, '[data-role="expert-heal-panel"]');
      expect(required(healPanel, '[data-action="heal"]').textContent).toBe('Curar');
      expect(panel.querySelector('[data-action="heal"]')).toBeNull();
      expect(
        required(body, '[data-role="tech-upgrade"] [data-field="tech-upgrade"]'),
      ).toBeTruthy();
      expect(
        required(body, '[data-role="basic-upgrade"] [data-field="basic-upgrade"]'),
      ).toBeTruthy();

      for (const otherCard of cards) {
        if (otherCard === card) continue;
        expect(otherCard.contains(panel)).toBe(false);
        expect(otherCard.contains(healPanel)).toBe(false);
      }
    }

    expect(new Set(panels).size).toBe(2);
  });

  it('rebuilds the player-cards frame when a reload returns a different player count', async () => {
    const initial = terminalMixedRun();
    const repository = new InMemoryRunRepository([initial]);
    const screen = createRunDetailScreen(createDeps(initial, {}, repository));
    const element = mount(screen);
    await screen.load();

    const initialFrame = required(element, '[data-role="player-cards"]');
    expect(initialFrame.dataset.players).toBe('3');
    expect(playerCards(initialFrame)).toHaveLength(3);

    await repository.put(normalRun());
    await screen.load();

    const frame = required(element, '[data-role="player-cards"]');
    expect(element.querySelectorAll('[data-role="player-cards"]')).toHaveLength(1);
    expect(frame).not.toBe(initialFrame);
    expect(initialFrame.isConnected).toBe(false);
    expect(frame.dataset.players).toBe('1');
    const cards = playerCards(frame);
    expect(cards).toHaveLength(1);
    expect(cards.map((card) => card.dataset.player)).toEqual(['1']);
    expect(element.querySelector('[data-role="player-card"][data-player="2"]')).toBeNull();
    expect(element.querySelector('[data-role="player-card"][data-player="3"]')).toBeNull();
  });
});
