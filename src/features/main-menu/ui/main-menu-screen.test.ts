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
} as const;

const ENTRY_ACTIONS = ['open-runs', 'open-statistics', 'open-campaigns'] as const;

const UNAVAILABLE_ACTIONS = ['open-runs', 'open-statistics'] as const;

let mounted: HTMLElement | null = null;

type SelectCampaignsSpy = ReturnType<typeof vi.fn<() => void>>;

interface TestMainMenu {
  readonly screen: MainMenuScreen;
  readonly onSelectCampaigns: SelectCampaignsSpy;
}

function createTestMainMenu(): TestMainMenu {
  const onSelectCampaigns = vi.fn<() => void>();
  const deps: MainMenuScreenDeps = { onSelectCampaigns };
  return { screen: createMainMenuScreen(deps), onSelectCampaigns };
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

  it('renders the three entries in order inside a navigation region named Menú principal', () => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    const nav = required(screen.element, 'nav');
    expect(nav.getAttribute('aria-label')).toBe(NAV_LABEL);
    expect(nav.dataset.role).toBe('main-menu-nav');

    const entries = Array.from(nav.querySelectorAll<HTMLButtonElement>('button'));
    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.dataset.action)).toEqual([...ENTRY_ACTIONS]);
    expect(Array.from(screen.element.querySelectorAll('button'))).toHaveLength(3);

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
    expect(Array.from(nav.querySelectorAll('[data-action]'))).toHaveLength(3);
  });
});

describe('createMainMenuScreen unavailable entries', () => {
  it('marks Mis partidas and Estadísticas as unavailable with visible Próximamente status', () => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    for (const action of UNAVAILABLE_ACTIONS) {
      const entry = entryOf(screen.element, action);

      expect(entry.getAttribute('aria-disabled')).toBe('true');
      expect(entry.disabled).toBe(false);
      expect(textOf(entry)).toContain(ENTRY_LABELS[action]);
      expect(textOf(entry)).toContain(UNAVAILABLE_STATUS_TEXT);

      const accessible = accessibleName(entry);
      expect(accessible).toContain(ENTRY_LABELS[action]);
      expect(accessible).toContain(UNAVAILABLE_STATUS_TEXT);
    }
  });

  it('does not invoke onSelectCampaigns when an unavailable entry is activated', () => {
    const { screen, onSelectCampaigns } = createTestMainMenu();
    mount(screen.element);

    for (const action of UNAVAILABLE_ACTIONS) {
      entryOf(screen.element, action).click();

      expect(onSelectCampaigns).not.toHaveBeenCalled();
      expect(entryOf(screen.element, action).getAttribute('aria-disabled')).toBe('true');
    }
  });

  it('keeps all three entries keyboard-focusable', () => {
    const { screen } = createTestMainMenu();
    mount(screen.element);

    for (const action of ENTRY_ACTIONS) {
      const entry = entryOf(screen.element, action);
      expect(entry.disabled).toBe(false);
      expect(entry.tabIndex).toBe(0);
    }
  });
});

describe('createMainMenuScreen campaigns entry', () => {
  it('opens the campaign selection when Campañas is activated', () => {
    const { screen, onSelectCampaigns } = createTestMainMenu();
    mount(screen.element);

    const entry = entryOf(screen.element, 'open-campaigns');
    expect(textOf(entry)).toContain(ENTRY_LABELS['open-campaigns']);
    expect(textOf(entry)).not.toContain(UNAVAILABLE_STATUS_TEXT);
    expect([null, 'false']).toContain(entry.getAttribute('aria-disabled'));
    expect(entry.disabled).toBe(false);
    expect(entry.tabIndex).toBe(0);

    entry.click();

    expect(onSelectCampaigns).toHaveBeenCalledTimes(1);
    expect(onSelectCampaigns).toHaveBeenCalledWith();
  });
});
