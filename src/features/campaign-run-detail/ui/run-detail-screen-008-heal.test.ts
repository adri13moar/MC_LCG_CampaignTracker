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
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';

const TODAY = '2026-12-09';
const RUN_ID = '008-DEV-HEAL-001';
const HEROE_ID = 'SMPP';
const HEROE_NAME = 'Spiderman (Peter Parker)';
const EXPLANATION =
  'Coloca 1 contador de secreto en un entorno de Miembro de la Junta para curar daño igual al REC del héroe.';
const REC_ERROR = 'Introduce un REC válido.';

const BOARD_MEMBER_OPTIONS = [
  { value: 'medicalDirector', label: 'Director médico' },
  { value: 'surveillanceDirector', label: 'Director de vigilancia' },
  { value: 'operationsDirector', label: 'Directora de operaciones' },
] as const;

function resultText(directorLabel: string, healed: number): string {
  return `Contador de secreto en ${directorLabel}: ${healed} puntos de vida curados.`;
}

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  currentHp?: number;
  heroeRec?: number;
  scenarios?: CampaignRun['scenarios'];
  remainingSecrets?: CampaignRun['remainingSecrets'];
}

function run008(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    currentHp = 4,
    heroeRec,
    scenarios,
    remainingSecrets,
  } = options;

  const shared = { playerName: 'Jugador 1', heroeId: HEROE_ID, heroeName: HEROE_NAME };
  const base =
    campaignDifficulty === 'EXPERT'
      ? makeValidExpertPlayer({ ...shared, currentHp })
      : makeValidNormalPlayer(shared);
  const player = { playerNumber: 1, ...base } as PlayerData & { heroeRec?: number };
  if (heroeRec !== undefined) player.heroeRec = heroeRec;

  const run = makeValidRun({
    runId: RUN_ID,
    campaignId: '008',
    status,
    endDate: status === 'IN_PROGRESS' ? null : TODAY,
    playerCount: 1,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players: [player],
    scenarios: scenarios ?? {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING', guessedMole: null },
    },
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = remainingSecrets ?? {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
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
    campaignName: 'Agentes de S.H.I.E.L.D.',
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

function currentHpText(element: HTMLElement, playerNumber = 1): string {
  return (
    required(
      element,
      `[data-role="player-entry"][data-player="${playerNumber}"] [data-role="current-hp"]`,
    ).textContent ?? ''
  );
}

function healDialog(): HTMLDialogElement {
  const dialog = document.querySelector<HTMLDialogElement>('[data-role="heal-dialog"]');
  if (dialog === null) throw new Error('Expected the heal dialog to be open');
  return dialog;
}

function setFieldValue(dialog: ParentNode, key: string, value: string): void {
  const control = required<HTMLInputElement | HTMLSelectElement>(
    dialog,
    `[data-role="heal-fields"] [data-field="${key}"]`,
  );
  control.value = value;
  control.dispatchEvent(new Event('input', { bubbles: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('campaign 008 run detail Expert heal integration', () => {
  it('renders an enabled Curar panel and opens the shared dialog with explanation and fields', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run008({ currentHp: 4 });
    const snapshot = structuredClone(run);
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const panel = required(
      element,
      '[data-role="player-entry"][data-player="1"] [data-role="expert-heal-panel"]',
    );
    expect(panel.tagName).toBe('DIV');
    const button = healButton(element);
    expect(button.isConnected).toBe(true);
    expect(button.textContent).toBe('Curar');
    expect(button.disabled).toBe(false);
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    button.click();
    const dialog = healDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.open).toBe(true);
    expect(required(dialog, '#heal-dialog-title').textContent).toBe('Curar');
    expect(
      Array.from(dialog.querySelectorAll('p')).some(
        (paragraph) => paragraph.textContent === EXPLANATION,
      ),
    ).toBe(true);
    expect(required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').textContent).toBe(
      'Cancelar',
    );
    expect(required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').textContent).toBe(
      'Curar',
    );

    const fields = required(dialog, '[data-role="heal-fields"]');
    const rec = required<HTMLInputElement>(fields, '[data-field="rec"]');
    expect(rec.tagName).toBe('INPUT');
    expect(rec.type).toBe('number');
    expect(rec.getAttribute('step')).toBe('1');
    expect(rec.value).toBe('');
    expect(rec.closest('label')?.textContent).toContain('REC del héroe');

    const board = required<HTMLSelectElement>(fields, '[data-field="boardMember"]');
    expect(board.tagName).toBe('SELECT');
    expect(board.closest('label')?.textContent).toContain('Miembro de la Junta');
    expect(
      [...board.options].map((option) => ({
        value: option.value,
        label: option.textContent,
      })),
    ).toEqual([...BOARD_MEMBER_OPTIONS]);
    expect(board.value).toBe('medicalDirector');

    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(snapshot);
  });

  it.each(['', '0', '-1', '1.5', 'abc'])(
    'shows the invalid REC message without persisting when REC is %j',
    async (rawRec) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run008({ currentHp: 4 });
      const snapshot = structuredClone(run);
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      healButton(element).click();
      const dialog = healDialog();
      setFieldValue(dialog, 'rec', rawRec);
      required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

      await vi.waitFor(() => {
        expect(required(dialog, '[data-role="heal-message"]').textContent).toBe(REC_ERROR);
      });
      expect(dialog.isConnected).toBe(true);
      expect(dialog.querySelector('[data-role="heal-fields"]')).not.toBeNull();
      expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
      expect(await repository.get(RUN_ID)).toEqual(snapshot);
    },
  );

  it('persists one heal storing heroeRec, healed HP, the director increment and the result text', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run008({ currentHp: 4 });
    const expected = structuredClone(run);
    expected.players[0].currentHp = 7;
    (expected.players[0] as PlayerData & { heroeRec?: number }).heroeRec = 3;
    expected.remainingSecrets![2]!.operationsDirector = 3;
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    healButton(element).click();
    const dialog = healDialog();
    setFieldValue(dialog, 'rec', '3');
    setFieldValue(dialog, 'boardMember', 'operationsDirector');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      expect(await repository.get(RUN_ID)).toEqual(expected);
    });
    expect(put).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        resultText('Directora de operaciones', 3),
      );
    });
    expect(dialog.querySelector('[data-role="heal-fields"]')).toBeNull();
    expect(required<HTMLButtonElement>(dialog, '[data-action="close-heal"]').textContent).toBe(
      'Cerrar',
    );
    await vi.waitFor(() => {
      expect(currentHpText(element)).toBe('HP actual: 7');
    });
    expect(put).toHaveBeenCalledOnce();
    expect(random).not.toHaveBeenCalled();
  });

  it('hides REC on the second use, reuses stored heroeRec, caps secrets and heals remaining damage', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run008({
      currentHp: 3,
      remainingSecrets: {
        1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
        2: { medicalDirector: 3, surveillanceDirector: 2, operationsDirector: 2 },
        3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
        4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
      },
    });
    const expectedFirst = structuredClone(run);
    expectedFirst.players[0].currentHp = 7;
    (expectedFirst.players[0] as PlayerData & { heroeRec?: number }).heroeRec = 4;
    const expectedSecond = structuredClone(expectedFirst);
    expectedSecond.players[0].currentHp = 10;
    expectedSecond.remainingSecrets![2]!.operationsDirector = 3;
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    healButton(element).click();
    const firstDialog = healDialog();
    setFieldValue(firstDialog, 'rec', '4');
    required<HTMLButtonElement>(firstDialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      expect(await repository.get(RUN_ID)).toEqual(expectedFirst);
    });
    await vi.waitFor(() => {
      expect(required(firstDialog, '[data-role="heal-result"]').textContent).toBe(
        resultText('Director médico', 4),
      );
    });
    expect(put).toHaveBeenCalledOnce();
    required<HTMLButtonElement>(firstDialog, '[data-action="close-heal"]').click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();

    await vi.waitFor(() => {
      expect(currentHpText(element)).toBe('HP actual: 7');
    });
    const secondButton = healButton(element);
    expect(secondButton.disabled).toBe(false);
    secondButton.click();
    const secondDialog = healDialog();
    expect(secondDialog.querySelector('[data-role="heal-fields"]')).not.toBeNull();
    expect(secondDialog.querySelector('[data-field="rec"]')).toBeNull();
    const board = required<HTMLSelectElement>(
      secondDialog,
      '[data-role="heal-fields"] [data-field="boardMember"]',
    );
    expect(board.value).toBe('medicalDirector');
    setFieldValue(secondDialog, 'boardMember', 'operationsDirector');
    required<HTMLButtonElement>(secondDialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      expect(await repository.get(RUN_ID)).toEqual(expectedSecond);
    });
    await vi.waitFor(() => {
      expect(required(secondDialog, '[data-role="heal-result"]').textContent).toBe(
        resultText('Directora de operaciones', 3),
      );
    });
    expect(put).toHaveBeenCalledTimes(2);
    expect(secondDialog.querySelector('[data-role="heal-fields"]')).toBeNull();
    await vi.waitFor(() => {
      expect(currentHpText(element)).toBe('HP actual: 10');
      expect(healButton(element).disabled).toBe(true);
    });
    expect(random).not.toHaveBeenCalled();
  });

  it('does not change remainingSecrets when scenario 5 is current', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run008({
      currentHp: 5,
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: {
          status: 'CURRENT',
          guessedMole: null,
          neededExtraAttempts: false,
          assignedEvidence: [],
        },
      },
      remainingSecrets: {
        1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
        2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
        3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
        4: { medicalDirector: 3, surveillanceDirector: 2, operationsDirector: 2 },
      },
    });
    const expected = structuredClone(run);
    expected.players[0].currentHp = 7;
    (expected.players[0] as PlayerData & { heroeRec?: number }).heroeRec = 2;
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    healButton(element).click();
    const dialog = healDialog();
    setFieldValue(dialog, 'rec', '2');
    setFieldValue(dialog, 'boardMember', 'surveillanceDirector');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(async () => {
      expect(await repository.get(RUN_ID)).toEqual(expected);
    });
    const saved = await repository.get(RUN_ID);
    expect(saved?.remainingSecrets).toEqual(run.remainingSecrets);
    expect(saved?.remainingSecrets?.[5]).toBeUndefined();
    expect(put).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        resultText('Director de vigilancia', 2),
      );
    });
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['cancel', 'escape', 'cancel-event'] as const)(
    'closes the heal dialog on %s without persisting or drawing randomness',
    async (trigger) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run008({ currentHp: 4 });
      const snapshot = structuredClone(run);
      const repository = new InMemoryRunRepository([run]);
      const put = vi.spyOn(repository, 'put');
      const { element } = await mountRun(run, repository);

      healButton(element).click();
      const dialog = healDialog();
      if (trigger === 'cancel') {
        required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      } else if (trigger === 'escape') {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else {
        dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      }

      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(put).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
      expect(await repository.get(RUN_ID)).toEqual(snapshot);
    },
  );

  it('renders no Expert heal panel for a Normal run', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const run = run008({ campaignDifficulty: 'NORMAL' });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
    expect(element.querySelector('[data-action="heal"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['COMPLETED', 'ABANDONED', 'LOST'] as const)(
    'keeps the Curar panel visible and disabled for a %s run',
    async (status) => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
      const run = run008({ status, currentHp: 4 });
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
