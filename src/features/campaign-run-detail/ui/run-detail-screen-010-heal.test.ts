import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  Difficulty,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_010_SCENARIOS } from '../../campaign-010/domain/catalogs';
import { initializeCampaign010Run } from '../../campaign-010/domain/creation';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';

const TODAY = '2026-12-10';
const RUN_ID = '010-DEV-HEAL-001';
const PRINTED_HP = 10;
const EXPLANATION =
  'Recibe 1 carta de encuentro boca abajo para curar daño igual al REC del héroe.';
const INVALID_REC_MESSAGE = 'Introduce un REC válido.';

type PlayerWithRec = PlayerData & { heroeRec?: number };

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  currentHp?: number;
  heroeRec?: number;
}

function run010(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    currentHp = 5,
    heroeRec,
  } = options;
  const playerNumber = 1;
  const shared = {
    playerName: `Jugador ${playerNumber}`,
    heroeId: 'SMPP',
    heroeName: 'Spiderman (Peter Parker)',
  };
  const base =
    campaignDifficulty === 'EXPERT'
      ? makeValidExpertPlayer({ ...shared, currentHp })
      : makeValidNormalPlayer(shared);
  const player = { playerNumber, ...base } as PlayerWithRec;
  if (heroeRec !== undefined) player.heroeRec = heroeRec;

  const run = makeValidRun({
    runId: RUN_ID,
    campaignId: '010',
    status,
    endDate: status === 'IN_PROGRESS' ? null : TODAY,
    playerCount: 1,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players: [player],
    scenarios: Object.fromEntries(
      CAMPAIGN_010_SCENARIOS.map((scenario) => [scenario.key, { status: 'PENDING' }]),
    ),
  });
  return initializeCampaign010Run(run, 'ORDER');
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

async function mountRun(run: CampaignRun, repository?: RunRepository) {
  const repo = repository ?? new InMemoryRunRepository([run]);
  const deps: RunDetailDeps = {
    runId: RUN_ID,
    repository: repo,
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Fear No Evil',
    tabSync: createTabSync(),
  };
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  await screen.load();
  return { deps, element: screen.element, repository: repo, screen };
}

function required<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function healPanel(element: HTMLElement, playerNumber = 1): HTMLElement | null {
  return element.querySelector<HTMLElement>(
    `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="expert-heal-panel"]`,
  );
}

function healButton(element: HTMLElement, playerNumber = 1): HTMLButtonElement {
  return required<HTMLButtonElement>(
    element,
    `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="expert-heal-panel"] [data-action="heal"]`,
  );
}

function currentHpInput(element: HTMLElement, playerNumber = 1): HTMLInputElement {
  return required<HTMLInputElement>(
    element,
    `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="current-hp"]`,
  );
}

function healDialog(): HTMLDialogElement {
  return required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
}

function setRecValue(dialog: HTMLDialogElement, value: string): void {
  const input = required<HTMLInputElement>(
    dialog,
    '[data-role="heal-fields"] [data-field="rec"]',
  );
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('campaign 010 run detail Expert heal integration', () => {
  it('renders an enabled shared Curar button on all-pending scenarios and opens the dialog with the REC field', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run010({ currentHp: 5 });
    expect(Object.values(run.scenarios).every((scenario) => scenario.status === 'PENDING')).toBe(
      true,
    );
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(healPanel(element)).not.toBeNull();
    const button = healButton(element);
    expect(button.textContent).toBe('Curar');
    expect(button.disabled).toBe(false);
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    button.click();
    const dialog = healDialog();
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain(EXPLANATION);
    const rec = required<HTMLInputElement>(
      dialog,
      '[data-role="heal-fields"] [data-field="rec"]',
    );
    expect(rec.tagName).toBe('INPUT');
    expect(rec.type).toBe('number');
    expect(rec.closest('label')?.textContent).toContain('REC del héroe');
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it('persists a valid REC once, stores heroeRec, heals by REC, shows the result and updates UI HP', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run010({ currentHp: 5 });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    healButton(element).click();
    const dialog = healDialog();
    setRecValue(dialog, '3');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      const saved = await repository.get(RUN_ID);
      expect(saved?.players[0]?.currentHp).toBe(8);
      expect((saved?.players[0] as PlayerWithRec | undefined)?.heroeRec).toBe(3);
    });
    expect(put).toHaveBeenCalledOnce();
    const saved = await repository.get(RUN_ID);
    expect((saved?.players[0] as PlayerWithRec).heroeRec).toBe(3);
    expect(
      Object.values(saved?.scenarios ?? {}).every((scenario) => !('healedPlayers' in scenario)),
    ).toBe(true);

    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        'Carta de encuentro boca abajo: 3 puntos de vida curados.',
      );
    });
    await vi.waitFor(() => {
      expect(currentHpInput(element).value).toBe('8');
    });
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['', '0', '1.5', '-1'])(
    'shows the invalid REC message without saving for raw input %j',
    async (raw) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run010({ currentHp: 5 });
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      healButton(element).click();
      const dialog = healDialog();
      setRecValue(dialog, raw);
      required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

      await vi.waitFor(() => {
        expect(required(dialog, '[data-role="heal-message"]').textContent).toBe(
          INVALID_REC_MESSAGE,
        );
      });
      expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0]?.currentHp).toBe(5);
      expect((stored?.players[0] as PlayerWithRec | undefined)?.heroeRec).toBeUndefined();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('skips the REC field for a stored heroeRec, reuses it, clamps to printed HP and disables at full HP', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run010({ currentHp: 8, heroeRec: 3 });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(healButton(element).disabled).toBe(false);
    healButton(element).click();
    const dialog = healDialog();
    expect(dialog.textContent).toContain(EXPLANATION);
    expect(dialog.querySelector('[data-field="rec"]')).toBeNull();
    expect(dialog.querySelector('[data-role="heal-fields"]')).toBeNull();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      const saved = await repository.get(RUN_ID);
      expect(saved?.players[0]?.currentHp).toBe(PRINTED_HP);
      expect((saved?.players[0] as PlayerWithRec | undefined)?.heroeRec).toBe(3);
    });
    expect(put).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        'Carta de encuentro boca abajo: 2 puntos de vida curados.',
      );
    });
    await vi.waitFor(() => {
      expect(currentHpInput(element).value).toBe('10');
      expect(healButton(element).disabled).toBe(true);
    });

    required<HTMLButtonElement>(dialog, '[data-action="close-heal"]').click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    healButton(element).click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    expect(put).toHaveBeenCalledOnce();
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['cancel', 'escape'] as const)(
    'closes the heal dialog on %s without writing or drawing randomness',
    async (trigger) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run010({ currentHp: 5 });
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      healButton(element).click();
      const dialog = healDialog();
      setRecValue(dialog, '3');
      if (trigger === 'cancel') {
        required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      } else {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }

      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0]?.currentHp).toBe(5);
      expect((stored?.players[0] as PlayerWithRec | undefined)?.heroeRec).toBeUndefined();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('renders no Expert heal panel for a Normal run', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run010({ campaignDifficulty: 'NORMAL' });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
    expect(element.querySelector('[data-action="heal"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['COMPLETED', 'ABANDONED', 'LOST'] as const)(
    'keeps the Curar button visible but disabled for a %s run',
    async (status) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run010({ status, currentHp: 5 });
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
});
