import { afterEach, describe, expect, it, vi } from 'vitest';

import { manifestData } from '../../../pwa/manifest-data';
import { createMainMenuScreen } from './main-menu-screen';
import type { MainMenuScreen, MainMenuScreenDeps } from './main-menu-screen';

const NAV_LABEL = 'Menú principal';
const UNAVAILABLE_STATUS_TEXT = 'Próximamente';

const ENTRY_LABELS = {
  'open-runs': 'Mis partidas',
  'open-statistics': 'Estadísticas',
  'open-campaigns': 'Campañas',
  'open-backup': 'Copia de seguridad',
} as const;

const ENTRY_ACTIONS = [
  'open-runs',
  'open-statistics',
  'open-campaigns',
  'open-backup',
] as const;

let mounted: HTMLElement | null = null;

type SelectSpy = ReturnType<typeof vi.fn<() => void>>;

type HandlerName =
  | 'onSelectRuns'
  | 'onSelectStatistics'
  | 'onSelectCampaigns'
  | 'onSelectBackup';

interface TestMainMenu {
  readonly screen: MainMenuScreen;
  readonly onSelectRuns: SelectSpy;
  readonly onSelectCampaigns: SelectSpy;
  readonly onSelectStatistics: SelectSpy;
  readonly onSelectBackup: SelectSpy;
}

const ENTRY_HANDLERS: {
  readonly action: (typeof ENTRY_ACTIONS)[number];
  readonly handler: HandlerName;
}[] = [
  { action: 'open-runs', handler: 'onSelectRuns' },
  { action: 'open-statistics', handler: 'onSelectStatistics' },
  { action: 'open-campaigns', handler: 'onSelectCampaigns' },
  { action: 'open-backup', handler: 'onSelectBackup' },
];

const HANDLER_NAMES: HandlerName[] = [
  'onSelectRuns',
  'onSelectStatistics',
  'onSelectCampaigns',
  'onSelectBackup',
];

function createTestMainMenu(): TestMainMenu {
  const onSelectRuns = vi.fn<() => void>();
  const onSelectStatistics = vi.fn<() => void>();
  const onSelectCampaigns = vi.fn<() => void>();
  const onSelectBackup = vi.fn<() => void>();

  const deps: MainMenuScreenDeps = {
    onSelectRuns,
    onSelectStatistics,
    onSelectCampaigns,
    onSelectBackup,
  };

  return {
    screen: createMainMenuScreen(deps),
    onSelectRuns,
    onSelectCampaigns,
    onSelectStatistics,
    onSelectBackup,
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

function requiredButton(root: ParentNode, selector: string): HTMLButtonElement {
  const element = root.querySelector<HTMLButtonElement>(selector);
  if (element === null) throw new Error(`Expected button matching ${selector}`);
  return element;
}

function entryOf(root: HTMLElement, action: keyof typeof ENTRY_LABELS): HTMLButtonElement {
  return requiredButton(root, `[data-action="${action}"]`);
}

function textOf(element: Element): string {
  return element.textContent ?? '';
}

function accessibleName(element: HTMLElement): string {
  return element.getAttribute('aria-label') ?? textOf(element);
}

afterEach(() => {
  if (mounted !== null) {
    mounted.remove();
    mounted = null;
  }
});

describe('createMainMenuScreen structure', () => {
  it('renders a section root with a single level-one heading equal to the manifest name', () => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    expect(screen.element.tagName).toBe('SECTION');
    expect(screen.element.dataset.role).toBe('main-menu');

    const headings = Array.from(screen.element.querySelectorAll('h1'));
    expect(headings).toHaveLength(1);
    expect(textOf(headings[0])).toBe(manifestData.name);
  });

  it('renders the four entries in order inside a navigation region named Menú principal', () => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    const nav = required(screen.element, 'nav');
    expect(nav.getAttribute('aria-label')).toBe(NAV_LABEL);
    expect(nav.dataset.role).toBe('main-menu-nav');

    const entries = Array.from(nav.querySelectorAll<HTMLButtonElement>('button'));
    expect(entries).toHaveLength(4);
    expect(entries.map((entry) => entry.dataset.action)).toEqual([...ENTRY_ACTIONS]);
    expect(Array.from(screen.element.querySelectorAll('button'))).toHaveLength(4);

    for (const action of ENTRY_ACTIONS) {
      const entry = entryOf(nav, action);
      expect(entry.tagName).toBe('BUTTON');
      expect(entry.type).toBe('button');
      expect(textOf(entry)).toContain(ENTRY_LABELS[action]);
      expect(entry.closest('nav')).toBe(nav);
    }
  });

  it('renders synchronously without a catalog and does not expose a load method', () => {
    expect(() => createTestMainMenu()).not.toThrow();

    const { screen } = createTestMainMenu();
    expect('load' in screen).toBe(false);

    mount(screen.element);
    const nav = required(screen.element, '[data-role="main-menu-nav"]');
    expect(Array.from(nav.querySelectorAll('[data-action]'))).toHaveLength(4);
  });
});

describe('createMainMenuScreen entries', () => {
  it.each([...ENTRY_ACTIONS])('keeps %s enabled and free of a Próximamente status', (action) => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    const entry = entryOf(screen.element, action);

    expect(textOf(entry)).toContain(ENTRY_LABELS[action]);
    expect(textOf(entry)).not.toContain(UNAVAILABLE_STATUS_TEXT);
    expect([null, 'false']).toContain(entry.getAttribute('aria-disabled'));
    expect(entry.disabled).toBe(false);
    expect(entry.tabIndex).toBe(0);
  });

  it.each([...ENTRY_HANDLERS])(
    'calls only $handler exactly once when $action is activated',
    ({ action, handler }) => {
      const menu = createTestMainMenu();
      const spies: Record<HandlerName, SelectSpy> = {
        onSelectRuns: menu.onSelectRuns,
        onSelectStatistics: menu.onSelectStatistics,
        onSelectCampaigns: menu.onSelectCampaigns,
        onSelectBackup: menu.onSelectBackup,
      };
      mount(menu.screen.element);

      entryOf(menu.screen.element, action).click();

      expect(spies[handler]).toHaveBeenCalledTimes(1);
      expect(spies[handler]).toHaveBeenCalledWith();

      for (const other of HANDLER_NAMES) {
        if (other !== handler) expect(spies[other]).not.toHaveBeenCalled();
      }
    },
  );

  it('keeps the entries keyboard-focusable in order with their accessible menu labels', () => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    const nav = required(screen.element, '[data-role="main-menu-nav"]');
    expect(nav.getAttribute('aria-label')).toBe(NAV_LABEL);
    expect(textOf(screen.element)).not.toContain(UNAVAILABLE_STATUS_TEXT);

    const entries = Array.from(nav.querySelectorAll<HTMLButtonElement>('button'));
    expect(entries.map((entry) => textOf(entry).trim())).toEqual([
      ENTRY_LABELS['open-runs'],
      ENTRY_LABELS['open-statistics'],
      ENTRY_LABELS['open-campaigns'],
      ENTRY_LABELS['open-backup'],
    ]);

    for (const entry of entries) {
      expect(entry.disabled).toBe(false);
      expect(entry.tabIndex).toBe(0);

      const action = entry.dataset.action as (typeof ENTRY_ACTIONS)[number];
      expect(accessibleName(entry)).toContain(ENTRY_LABELS[action]);
    }
  });

  it('declares the statistics handler as a required dependency', () => {
    const onSelectRuns = vi.fn<() => void>();
    const onSelectCampaigns = vi.fn<() => void>();

    // F023-FR-001: the statistics entry has a destination, so its handler is required.
    // The directive is unused while `onSelectStatistics` stays optional in the deps type.
    // @ts-expect-error the statistics handler is a required menu dependency.
    const deps: MainMenuScreenDeps = { onSelectRuns, onSelectCampaigns };

    expect(deps.onSelectRuns).toBe(onSelectRuns);
    expect(deps.onSelectCampaigns).toBe(onSelectCampaigns);
  });
});
