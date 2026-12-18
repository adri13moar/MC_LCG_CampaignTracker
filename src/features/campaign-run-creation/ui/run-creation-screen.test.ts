import { afterEach, describe, expect, it, vi } from 'vitest';

import type { HeroCatalogEntry } from '../../campaign-run-detail/data/hero-catalog';
import { InMemoryRunIdCounterStore } from '../../run-lifecycle/data/run-id-counter';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { createRunCreationScreen } from './run-creation-screen';
import type { RunCreationDeps } from './run-creation-screen';

let mounted: HTMLElement | null = null;

const TODAY = '2026-12-10';

const CATALOG: readonly HeroCatalogEntry[] = [
  { heroeId: 'AAA1', heroeName: 'Alpha', heroeAlterEgo: 'A', heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: 'BBB2', heroeName: 'Beta', heroeAlterEgo: 'B', heroePrintedHp: 12, heroeSpecificAlly: [] },
  { heroeId: 'CCC3', heroeName: 'Gamma', heroeAlterEgo: 'C', heroePrintedHp: 14, heroeSpecificAlly: [] },
  { heroeId: 'ADWA', heroeName: 'Adam Warlock', heroeAlterEgo: 'Adam Warlock', heroePrintedHp: 11, heroeSpecificAlly: [] },
  { heroeId: 'SPWO', heroeName: 'Spiderwoman', heroeAlterEgo: 'Jessica Drew', heroePrintedHp: 11, heroeSpecificAlly: [] },
];

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3'];

function createDeps(overrides: Partial<RunCreationDeps> = {}): RunCreationDeps {
  return {
    campaignId: '001',
    campaignName: 'La Tiranía de Cráneo Rojo',
    today: TODAY,
    heroCatalog: CATALOG,
    scenarioKeys: SCENARIO_KEYS,
    repository: new InMemoryRunRepository(),
    counters: new InMemoryRunIdCounterStore(),
    onCreated: vi.fn<(run: CampaignRun) => void>(),
    onCancel: vi.fn<() => void>(),
    ...overrides,
  };
}

function mount(element: HTMLElement): void {
  document.body.append(element);
  mounted = element;
}

function required(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function playerSection(root: ParentNode, playerNumber: number): HTMLElement {
  return required(root, `[data-role="player-section"][data-player-number="${playerNumber}"]`);
}

function field(root: ParentNode, name: string, playerNumber?: number): HTMLElement {
  const scope = playerNumber === undefined ? root : playerSection(root, playerNumber);
  return required(scope, `[data-field="${name}"]`);
}

function controlLabelText(control: HTMLElement): string {
  const label = control.closest('label');
  if (label === null) throw new Error('Expected control inside a label');
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('select, input, textarea, button').forEach((node) => node.remove());
  return (clone.textContent ?? '').trim();
}

function setValue(control: HTMLElement, value: string): void {
  if (control instanceof HTMLSelectElement || control instanceof HTMLInputElement) {
    control.value = value;
  }
  control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? 'change' : 'input', {
    bubbles: true,
  }));
}

function fillPlayer(
  root: ParentNode,
  playerNumber: number,
  values: { name?: string; hero?: string; aspect?: string; secondaryAspect?: string } = {},
): void {
  const { name = 'Ana', hero = 'AAA1', aspect = 'LEADERSHIP', secondaryAspect } = values;
  setValue(field(root, 'player-name', playerNumber), name);
  setValue(field(root, 'hero', playerNumber), hero);
  const section = playerSection(root, playerNumber);
  const aspectControl = section.querySelector<HTMLElement>('[data-field="aspect"]');
  if (aspectControl !== null) {
    setValue(aspectControl, aspect);
  }
  if (secondaryAspect !== undefined) {
    setValue(field(section, 'secondaryAspect'), secondaryAspect);
  }
}

function options(control: HTMLElement): string[] {
  if (!(control instanceof HTMLSelectElement)) throw new Error('Expected a select');
  return Array.from(control.options, (option) => option.value).filter((value) => value !== '');
}

function disabledOptionValues(control: HTMLElement): string[] {
  if (!(control instanceof HTMLSelectElement)) throw new Error('Expected a select');
  return Array.from(control.options)
    .filter((option) => option.disabled)
    .map((option) => option.value);
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  vi.restoreAllMocks();
});

describe('createRunCreationScreen rendering', () => {
  it('renders the campaign context, defaults and actions', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);

    expect(screen.element.dataset.campaign).toBe('001');
    expect(screen.element.dataset.theme).toBe('campaign');
    expect(required(screen.element, '[data-role="creation-heading"]').textContent).toBe(
      'Nueva partida',
    );
    expect(screen.element.textContent).toContain('La Tiranía de Cráneo Rojo');
    expect((field(screen.element, 'start-date') as HTMLInputElement).value).toBe(TODAY);
    expect((field(screen.element, 'player-count') as HTMLSelectElement).value).toBe('1');
    expect((field(screen.element, 'campaign-difficulty') as HTMLSelectElement).value).toBe(
      'NORMAL',
    );
    expect((field(screen.element, 'scenario-difficulty') as HTMLSelectElement).value).toBe(
      'NORMAL',
    );
    expect(screen.element.querySelectorAll('[data-role="player-section"]')).toHaveLength(1);
    expect(required(screen.element, '[data-action="create-run"]').textContent).toBe(
      'Crear partida',
    );

    const header = required(screen.element, '[data-role="creation-header"]');
    const actions = required(screen.element, '[data-role="creation-actions"]');
    const cancel = required(screen.element, '[data-action="cancel"]');
    expect(cancel.textContent).toBe('Cancelar');
    expect(cancel.getAttribute('type')).toBe('button');
    // The cancel action belongs to the actions row, next to the create action.
    expect(actions.contains(cancel)).toBe(true);
    expect(header.querySelector('[data-action="cancel"]')).toBeNull();
  });

  it('renders the shared campaign banner with the catalog cover', () => {
    const screen = createRunCreationScreen(
      createDeps({ coverUrl: '/campaigns/001/cover.webp' }),
    );
    mount(screen.element);

    const header = required(screen.element, '[data-role="campaign-header"]');
    const cover = required(header, 'img[data-role="campaign-header-cover"]');
    expect(cover.getAttribute('src')).toBe('/campaigns/001/cover.webp');
    expect(cover.getAttribute('alt')).toBe('La Tiranía de Cráneo Rojo');
    expect(required(header, '[data-role="campaign-header-name"]').textContent).toBe(
      'La Tiranía de Cráneo Rojo',
    );
    expect(required(screen.element, '[data-role="creation-heading"]').textContent).toBe(
      'Nueva partida',
    );
    expect(screen.element.querySelectorAll('h1')).toHaveLength(1);
  });

  it('falls back to the banner placeholder when no cover is provided', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);

    const header = required(screen.element, '[data-role="campaign-header"]');
    expect(header.querySelector('img[data-role="campaign-header-cover"]')).toBeNull();
    expect(
      required(header, '[data-role="campaign-header-cover-placeholder"]').textContent,
    ).toBe('La Tiranía de Cráneo Rojo');
    expect(screen.element.querySelectorAll('h1')).toHaveLength(1);
  });

  it('places the cancel action directly after the create action', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);

    const actions = required(screen.element, '[data-role="creation-actions"]');
    const buttons = Array.from(actions.querySelectorAll<HTMLElement>('button'));

    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.dataset.action).toBe('create-run');
    expect(buttons[1]?.dataset.action).toBe('cancel');
  });

  it('adds the villain mode select only for campaign 010', () => {
    const base = createRunCreationScreen(createDeps());
    mount(base.element);
    expect(base.element.querySelector('[data-field="villain-mode"]')).toBeNull();
    base.element.remove();

    const screen = createRunCreationScreen(
      createDeps({ campaignId: '010', campaignName: 'Fear No Evil' }),
    );
    mount(screen.element);
    const control = field(screen.element, 'villain-mode') as HTMLSelectElement;
    expect(control.value).toBe('ORDER');
    expect(options(control)).toEqual(['ORDER', 'RANDOM']);
  });

  it('focuses the heading when the screen loads', async () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);

    await screen.load();

    expect(document.activeElement).toBe(
      required(screen.element, '[data-role="creation-heading"]'),
    );
  });

  it('gives each player name field a label that identifies its player', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);
    setValue(field(screen.element, 'player-count'), '2');

    const firstLabel = field(screen.element, 'player-name', 1).closest('label');
    const secondLabel = field(screen.element, 'player-name', 2).closest('label');

    expect(firstLabel?.textContent).toBe('Nombre del jugador 1');
    expect(secondLabel?.textContent).toBe('Nombre del jugador 2');
  });

  it('lists the catalog heroes and the five aspects in each player section', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);

    expect(options(field(screen.element, 'hero', 1))).toEqual([
      'AAA1',
      'BBB2',
      'CCC3',
      'ADWA',
      'SPWO',
    ]);
    expect(options(field(screen.element, 'aspect', 1))).toEqual([
      'LEADERSHIP',
      'JUSTICE',
      'PROTECTION',
      'AGGRESSION',
      'POOL',
    ]);
    expect((field(screen.element, 'hero', 1) as HTMLSelectElement).value).toBe('');
    expect((field(screen.element, 'aspect', 1) as HTMLSelectElement).value).toBe('');
  });
});

describe('createRunCreationScreen hero aspect controls', () => {
  it('shows the Aspecto selector for a standard hero', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);
    setValue(field(screen.element, 'hero', 1), 'AAA1');

    const aspect = field(screen.element, 'aspect', 1);
    const scope = playerSection(screen.element, 1);
    expect(controlLabelText(aspect)).toBe('Aspecto');
    expect(options(aspect)).toEqual([
      'LEADERSHIP',
      'JUSTICE',
      'PROTECTION',
      'AGGRESSION',
      'POOL',
    ]);
    expect(scope.querySelector('[data-field="secondaryAspect"]')).toBeNull();
    expect(scope.querySelector('[data-role="aspect-chip"]')).toBeNull();
  });

  it('replaces Adam Warlock aspect selectors with the Multiaspecto chip', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'ADWA');

    const scope = playerSection(screen.element, 1);
    expect(scope.querySelector('[data-field="aspect"]')).toBeNull();
    expect(scope.querySelector('[data-field="secondaryAspect"]')).toBeNull();
    const chip = required(scope, '[data-role="aspect-chip"][data-value="MULTIASPECT"]');
    expect(chip.textContent?.trim()).toBe('Multiaspecto');
  });

  it('shows two labelled aspect selectors for Spiderwoman', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);
    setValue(field(screen.element, 'hero', 1), 'SPWO');

    const first = field(screen.element, 'aspect', 1);
    const second = field(screen.element, 'secondaryAspect', 1);
    const scope = playerSection(screen.element, 1);
    expect(controlLabelText(first)).toBe('Aspecto 1');
    expect(controlLabelText(second)).toBe('Aspecto 2');
    expect(options(first)).toEqual([
      'LEADERSHIP',
      'JUSTICE',
      'PROTECTION',
      'AGGRESSION',
      'POOL',
    ]);
    expect(options(second)).toEqual([
      'LEADERSHIP',
      'JUSTICE',
      'PROTECTION',
      'AGGRESSION',
      'POOL',
    ]);
    expect((first as HTMLSelectElement).value).toBe('');
    expect((second as HTMLSelectElement).value).toBe('');
    expect(scope.querySelector('[data-role="aspect-chip"]')).toBeNull();
  });

  it('disables the aspect selected in the other Spiderwoman selector and keeps both in sync', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'SPWO');

    const catalogAspects = ['LEADERSHIP', 'JUSTICE', 'PROTECTION', 'AGGRESSION', 'POOL'];
    let primary = field(screen.element, 'aspect', 1);
    let secondary = field(screen.element, 'secondaryAspect', 1);
    expect(disabledOptionValues(primary)).toEqual([]);
    expect(disabledOptionValues(secondary)).toEqual([]);

    setValue(primary, 'LEADERSHIP');

    primary = field(screen.element, 'aspect', 1);
    secondary = field(screen.element, 'secondaryAspect', 1);
    expect(disabledOptionValues(secondary)).toEqual(['LEADERSHIP']);
    expect(disabledOptionValues(primary)).toEqual([]);
    expect(options(secondary)).toEqual(catalogAspects);

    setValue(secondary, 'JUSTICE');

    primary = field(screen.element, 'aspect', 1);
    secondary = field(screen.element, 'secondaryAspect', 1);
    expect(disabledOptionValues(primary)).toEqual(['JUSTICE']);
    expect(disabledOptionValues(secondary)).toEqual(['LEADERSHIP']);
    expect(options(primary)).toEqual(catalogAspects);
    expect(options(secondary)).toEqual(catalogAspects);

    setValue(primary, 'PROTECTION');

    primary = field(screen.element, 'aspect', 1);
    secondary = field(screen.element, 'secondaryAspect', 1);
    expect(disabledOptionValues(secondary)).toEqual(['PROTECTION']);
    expect(disabledOptionValues(primary)).toEqual(['JUSTICE']);
    expect(options(primary)).toEqual(catalogAspects);
    expect(options(secondary)).toEqual(catalogAspects);
  });

  it('resets the player aspect entries when the selected hero changes', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);

    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'AAA1');
    setValue(field(screen.element, 'aspect', 1), 'LEADERSHIP');
    expect((field(screen.element, 'aspect', 1) as HTMLSelectElement).value).toBe('LEADERSHIP');

    setValue(field(screen.element, 'hero', 1), 'ADWA');
    const adamScope = playerSection(screen.element, 1);
    expect(adamScope.querySelector('[data-field="aspect"]')).toBeNull();
    expect(adamScope.querySelector('[data-field="secondaryAspect"]')).toBeNull();
    expect(
      required(adamScope, '[data-role="aspect-chip"][data-value="MULTIASPECT"]').textContent?.trim(),
    ).toBe('Multiaspecto');

    setValue(field(screen.element, 'hero', 1), 'BBB2');
    expect((field(screen.element, 'aspect', 1) as HTMLSelectElement).value).toBe('');
    required(screen.element, '[data-action="create-run"]').click();
    expect(
      required(screen.element, '[data-role="field-error"][data-field-key="player1.aspect"]')
        .textContent,
    ).toBe('Selecciona un aspecto.');
    expect(deps.onCreated).not.toHaveBeenCalled();

    setValue(field(screen.element, 'hero', 1), 'SPWO');
    expect((field(screen.element, 'aspect', 1) as HTMLSelectElement).value).toBe('');
    expect((field(screen.element, 'secondaryAspect', 1) as HTMLSelectElement).value).toBe('');
  });
});

describe('createRunCreationScreen player roster', () => {
  it('adds and removes player sections while keeping the surviving values', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);

    fillPlayer(screen.element, 1, { name: 'Ana' });
    setValue(field(screen.element, 'player-count'), '3');

    expect(screen.element.querySelectorAll('[data-role="player-section"]')).toHaveLength(3);
    expect((field(screen.element, 'player-name', 1) as HTMLInputElement).value).toBe('Ana');

    fillPlayer(screen.element, 3, { name: 'Cid', hero: 'CCC3', aspect: 'POOL' });
    setValue(field(screen.element, 'player-count'), '1');

    expect(screen.element.querySelectorAll('[data-role="player-section"]')).toHaveLength(1);
    expect((field(screen.element, 'player-name', 1) as HTMLInputElement).value).toBe('Ana');

    setValue(field(screen.element, 'player-count'), '2');
    expect((field(screen.element, 'player-name', 2) as HTMLInputElement).value).toBe('');
  });

  it('excludes a selected hero from the other players and restores it when changed', () => {
    const screen = createRunCreationScreen(createDeps());
    mount(screen.element);
    setValue(field(screen.element, 'player-count'), '2');

    setValue(field(screen.element, 'hero', 1), 'AAA1');

    expect(options(field(screen.element, 'hero', 2))).toEqual(['BBB2', 'CCC3', 'ADWA', 'SPWO']);
    expect((field(screen.element, 'hero', 1) as HTMLSelectElement).value).toBe('AAA1');

    setValue(field(screen.element, 'hero', 1), 'BBB2');

    expect(options(field(screen.element, 'hero', 2))).toEqual(['AAA1', 'CCC3', 'ADWA', 'SPWO']);
  });
});

describe('createRunCreationScreen validation', () => {
  it('shows every error at once, keeps the values and focuses the first invalid control', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);

    required(screen.element, '[data-action="create-run"]').click();

    expect(required(screen.element, '[data-role="field-error"][data-field-key="player1.playerName"]').textContent).toBe(
      'El nombre del jugador es obligatorio.',
    );
    expect(required(screen.element, '[data-role="field-error"][data-field-key="player1.heroeId"]').textContent).toBe(
      'Selecciona un superhéroe.',
    );
    expect(required(screen.element, '[data-role="field-error"][data-field-key="player1.aspect"]').textContent).toBe(
      'Selecciona un aspecto.',
    );
    expect(required(screen.element, '[data-role="form-status"]').textContent).not.toBe('');
    expect(document.activeElement).toBe(field(screen.element, 'player-name', 1));
    expect(deps.repository).toBeInstanceOf(InMemoryRunRepository);
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it('rejects a future start date and focuses it', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);

    setValue(field(screen.element, 'start-date'), '2026-12-11');
    required(screen.element, '[data-action="create-run"]').click();

    expect(required(screen.element, '[data-role="field-error"][data-field-key="startDate"]').textContent).toBe(
      'La fecha de inicio no puede ser futura.',
    );
    expect(document.activeElement).toBe(field(screen.element, 'start-date'));
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it('revalidates live after the first submission', async () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);

    required(screen.element, '[data-action="create-run"]').click();
    expect(screen.element.querySelector('[data-role="field-error"][data-field-key="player1.playerName"]')).not.toBeNull();

    fillPlayer(screen.element, 1);

    for (const key of ['player1.playerName', 'player1.heroeId', 'player1.aspect']) {
      const error = screen.element.querySelector<HTMLElement>(
        `[data-role="field-error"][data-field-key="${key}"]`,
      );
      expect(error?.hidden).toBe(true);
    }
  });

  it('shows a required error on both empty Spiderwoman selectors and focuses the first one', async () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'SPWO');

    required(screen.element, '[data-action="create-run"]').click();

    expect(
      required(screen.element, '[data-role="field-error"][data-field-key="player1.aspect"]')
        .textContent,
    ).toBe('Selecciona un aspecto.');
    expect(
      required(screen.element, '[data-role="field-error"][data-field-key="player1.secondaryAspect"]')
        .textContent,
    ).toBe('Selecciona un aspecto.');
    expect(document.activeElement).toBe(field(screen.element, 'aspect', 1));
    expect(deps.onCreated).not.toHaveBeenCalled();
    await expect(deps.repository.getAll()).resolves.toEqual([]);
  });

  it('requires the first Spiderwoman aspect and focuses it when only the second is selected', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'SPWO');
    setValue(field(screen.element, 'secondaryAspect', 1), 'JUSTICE');

    required(screen.element, '[data-action="create-run"]').click();

    expect(
      required(screen.element, '[data-role="field-error"][data-field-key="player1.aspect"]')
        .textContent,
    ).toBe('Selecciona un aspecto.');
    expect(document.activeElement).toBe(field(screen.element, 'aspect', 1));
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it('requires the second Spiderwoman aspect and focuses it when only the first is selected', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'SPWO');
    setValue(field(screen.element, 'aspect', 1), 'JUSTICE');

    required(screen.element, '[data-action="create-run"]').click();

    expect(
      required(screen.element, '[data-role="field-error"][data-field-key="player1.secondaryAspect"]')
        .textContent,
    ).toBe('Selecciona un aspecto.');
    expect(document.activeElement).toBe(field(screen.element, 'secondaryAspect', 1));
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it('rejects duplicate Spiderwoman aspects and focuses the conflicting secondary selector', async () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'SPWO');
    setValue(field(screen.element, 'aspect', 1), 'JUSTICE');
    setValue(field(screen.element, 'secondaryAspect', 1), 'JUSTICE');

    required(screen.element, '[data-action="create-run"]').click();

    expect(
      required(screen.element, '[data-role="field-error"][data-field-key="player1.secondaryAspect"]')
        .textContent,
    ).toBe('Selecciona dos aspectos diferentes.');
    expect(document.activeElement).toBe(field(screen.element, 'secondaryAspect', 1));
    expect(deps.onCreated).not.toHaveBeenCalled();
    await expect(deps.repository.getAll()).resolves.toEqual([]);
  });
});

describe('createRunCreationScreen submission', () => {
  it('persists a Normal run with canonical id and null HP, then reports it', async () => {
    const repository = new InMemoryRunRepository();
    const deps = createDeps({ repository });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1, { name: '  Ana  ' });

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
    const created = vi.mocked(deps.onCreated).mock.calls[0]?.[0];
    expect(created?.runId).toBe('001-AAA1-LEADERSHIP-001');
    expect(created?.players[0]?.playerName).toBe('Ana');
    expect(created?.players[0]?.currentHp).toBeNull();
    expect(created?.scenarios).toEqual({
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
    });
    await expect(repository.get('001-AAA1-LEADERSHIP-001')).resolves.toEqual(created);
  });

  it('persists an Adam Warlock player with an empty aspect list', async () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'ADWA');

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
    const created = vi.mocked(deps.onCreated).mock.calls[0]?.[0];
    expect(created?.players[0]?.aspects).toEqual([]);
  });

  it('persists a Spiderwoman player with aspects in aspect-catalog order', async () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-name', 1), 'Ana');
    setValue(field(screen.element, 'hero', 1), 'SPWO');
    setValue(field(screen.element, 'aspect', 1), 'JUSTICE');
    setValue(field(screen.element, 'secondaryAspect', 1), 'LEADERSHIP');

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
    const created = vi.mocked(deps.onCreated).mock.calls[0]?.[0];
    expect(created?.players[0]?.aspects).toEqual(['LEADERSHIP', 'JUSTICE']);
  });

  it('stores the campaign 010 villain mode and initializes the non-linear grid', async () => {
    const repository = new InMemoryRunRepository();
    const deps = createDeps({
      campaignId: '010',
      campaignName: 'Fear No Evil',
      scenarioKeys: ['scenario205', 'scenario206', 'scenario207', 'scenario208', 'scenario209'],
      repository,
    });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);
    setValue(field(screen.element, 'villain-mode'), 'RANDOM');

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
    const created = vi.mocked(deps.onCreated).mock.calls[0]?.[0];
    expect(created?.runId).toBe('010-AAA1-LEADERSHIP-001');
    expect(created?.villainMode).toBe('RANDOM');
    expect(created?.kingpin).toEqual({ isDefeated: false });
    expect(created?.removedCards).toEqual([]);
    expect(created?.trustEstablished).toBe(false);
    expect(created?.maryDefeated).toBe(false);
    expect(created?.scenarios.scenario205).toEqual({
      status: 'CURRENT',
      scenarioId: 205,
      isCompleted: false,
      assignedVillain: null,
      attemptState: 'NONE',
    });
    expect(created?.scenarios.scenario209).toMatchObject({
      status: 'PENDING',
      scenarioId: 209,
      isCompleted: false,
      assignedVillain: null,
      attemptState: 'NONE',
    });
    await expect(repository.get('010-AAA1-LEADERSHIP-001')).resolves.toEqual(created);
  });

  it('initializes Expert players with the printed HP of their heroes', async () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    setValue(field(screen.element, 'player-count'), '2');
    setValue(field(screen.element, 'campaign-difficulty'), 'EXPERT');
    fillPlayer(screen.element, 1, { hero: 'AAA1' });
    fillPlayer(screen.element, 2, { name: 'Bea', hero: 'CCC3', aspect: 'JUSTICE' });

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
    const created = vi.mocked(deps.onCreated).mock.calls[0]?.[0];
    expect(created?.players.map((player) => player.currentHp)).toEqual([10, 14]);
  });

  it('locks the action while saving and ignores repeated submissions', async () => {
    let release: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const repository = new InMemoryRunRepository();
    const originalPut = repository.put.bind(repository);
    const put = vi.spyOn(repository, 'put');
    put.mockImplementationOnce(async (run) => {
      await pending;
      await originalPut(run);
    });
    const deps = createDeps({ repository });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);

    const create = required(screen.element, '[data-action="create-run"]');
    create.click();
    create.click();

    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect((create as HTMLButtonElement).disabled).toBe(true);

    release?.();
    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
  });

  it('reports a failed write, keeps the form and retries the same creation', async () => {
    const repository = new InMemoryRunRepository();
    const originalPut = repository.put.bind(repository);
    const put = vi.spyOn(repository, 'put');
    put.mockRejectedValueOnce(new Error('storage full'));
    const deps = createDeps({ repository });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => {
      expect(required(screen.element, '[data-role="creation-error"]').textContent).toContain(
        'No se pudo crear la partida. Inténtalo de nuevo.',
      );
    });
    expect(required(screen.element, '[data-role="creation-error"]').getAttribute('role')).toBe(
      'alert',
    );
    expect(deps.onCreated).not.toHaveBeenCalled();
    expect((field(screen.element, 'player-name', 1) as HTMLInputElement).value).toBe('Ana');

    put.mockImplementation(async (run) => originalPut(run));
    required(screen.element, '[data-action="retry-creation"]').click();

    await vi.waitFor(() => expect(deps.onCreated).toHaveBeenCalledTimes(1));
    const created = vi.mocked(deps.onCreated).mock.calls[0]?.[0];
    expect(created?.runId).toBe('001-AAA1-LEADERSHIP-002');
  });

  it('discards the draft and returns when cancelling', () => {
    const deps = createDeps();
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);

    required(screen.element, '[data-action="cancel"]').click();

    expect(deps.onCancel).toHaveBeenCalledTimes(1);
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it('does not open the run when the user cancels during the write', async () => {
    let release: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const repository = new InMemoryRunRepository();
    const originalPut = repository.put.bind(repository);
    const put = vi.spyOn(repository, 'put');
    put.mockImplementationOnce(async (run) => {
      await pending;
      await originalPut(run);
    });
    const deps = createDeps({ repository });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);

    required(screen.element, '[data-action="create-run"]').click();
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));

    required(screen.element, '[data-action="cancel"]').click();
    expect(deps.onCancel).toHaveBeenCalledTimes(1);

    release?.();
    await vi.waitFor(() =>
      expect(required(screen.element, 'form').getAttribute('aria-busy')).toBe('false'),
    );
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it('shows the catalog failure and disables creation when no heroes are available', () => {
    const deps = createDeps({ heroCatalog: [] });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);

    expect(screen.element.textContent).toContain('No hay superhéroes disponibles.');
    expect((required(screen.element, '[data-action="create-run"]') as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it('reports sequence exhaustion with its own message', async () => {
    const deps = createDeps({
      counters: new InMemoryRunIdCounterStore({ '001-AAA1-LEADERSHIP': 999 }),
    });
    const screen = createRunCreationScreen(deps);
    mount(screen.element);
    fillPlayer(screen.element, 1);

    required(screen.element, '[data-action="create-run"]').click();

    await vi.waitFor(() => {
      expect(required(screen.element, '[data-role="creation-error"]').textContent).toContain(
        'No se pueden crear más partidas con este superhéroe y aspecto.',
      );
    });
    expect(deps.onCreated).not.toHaveBeenCalled();
  });
});
