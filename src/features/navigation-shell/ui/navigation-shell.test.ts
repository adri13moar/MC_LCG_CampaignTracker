import { afterEach, describe, expect, it, vi } from 'vitest';

import { createNavigationShell } from './navigation-shell';
import type { NavigationShell } from './navigation-shell';

const BACK_LABEL = 'Volver';
const BREADCRUMB_LABEL = 'Ruta de navegación';
const CAMPAIGN_NAME = 'Sinister Motives';

let mounted: HTMLElement | null = null;

interface MountedShell {
  shell: NavigationShell;
  onBack: ReturnType<typeof vi.fn<() => void>>;
}

function createShell(): MountedShell {
  const onBack = vi.fn<() => void>();
  const shell = createNavigationShell({ onBack });
  document.body.append(shell.element);
  mounted = shell.element;
  return { shell, onBack };
}

function query(root: HTMLElement, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function queryAll(root: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = query(root, selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function textOf(element: HTMLElement): string {
  return element.textContent ?? '';
}

function backControl(shell: NavigationShell): HTMLElement | null {
  return query(shell.element, '[data-action="back"]');
}

afterEach(() => {
  if (mounted !== null) {
    mounted.remove();
    mounted = null;
  }
});

describe('createNavigationShell structure', () => {
  it('renders a shell header, a labelled breadcrumb and a focusable main region', () => {
    const { shell } = createShell();

    const header = required(shell.element, '[data-role="navigation-shell"]');
    expect(header.tagName).toBe('HEADER');

    const breadcrumb = required(shell.element, '[data-role="breadcrumb"]');
    expect(breadcrumb.tagName).toBe('NAV');
    expect(breadcrumb.getAttribute('aria-label')).toBe(BREADCRUMB_LABEL);

    const content = required(shell.element, '[data-role="view-content"]');
    expect(content.tagName).toBe('MAIN');
    expect(content.getAttribute('tabindex')).toBe('-1');
    expect(shell.content).toBe(content);
  });
});

describe('createNavigationShell back control', () => {
  it('exposes the accessible name Volver and calls onBack on click', () => {
    const { shell, onBack } = createShell();
    shell.setView({ view: 'run-detail', campaignName: CAMPAIGN_NAME });

    const back = required(shell.element, '[data-action="back"]');
    expect(back).toBeInstanceOf(HTMLButtonElement);
    expect(back.tagName).toBe('BUTTON');
    expect((back as HTMLButtonElement).type).toBe('button');
    expect(textOf(back).trim()).toBe(BACK_LABEL);
    expect((back.getAttribute('aria-label') ?? textOf(back)).trim()).toBe(BACK_LABEL);

    back.click();

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('is absent at the root and during run creation', () => {
    const { shell } = createShell();

    shell.setView({ view: 'campaign-selection' });
    expect(backControl(shell)).toBeNull();

    shell.setView({ view: 'run-creation', campaignName: 'X' });
    expect(backControl(shell)).toBeNull();
  });

  it('is present on the run selection and on the run detail', () => {
    const { shell } = createShell();

    shell.setView({ view: 'run-selection', campaignName: CAMPAIGN_NAME });
    expect(backControl(shell)).not.toBeNull();

    shell.setView({ view: 'run-detail', campaignName: CAMPAIGN_NAME });
    expect(backControl(shell)).not.toBeNull();
  });
});

describe('createNavigationShell trail', () => {
  it('renders one trail level per entry and marks the last one as current', () => {
    const { shell } = createShell();
    shell.setView({ view: 'run-detail', campaignName: CAMPAIGN_NAME });

    const levels = queryAll(shell.element, '[data-role="trail-level"]');
    expect(levels.map(textOf)).toEqual(['Campañas', CAMPAIGN_NAME, 'Partida']);
    expect(levels[levels.length - 1].getAttribute('aria-current')).toBe('page');
    for (const level of levels.slice(0, -1)) {
      expect(level.hasAttribute('aria-current')).toBe(false);
    }
  });

  it('renders the root level alone for campaign selection', () => {
    const { shell } = createShell();
    shell.setView({ view: 'campaign-selection' });

    const levels = queryAll(shell.element, '[data-role="trail-level"]');
    expect(levels.map(textOf)).toEqual(['Campañas']);
    expect(levels[0].getAttribute('aria-current')).toBe('page');
  });

  it('keeps the breadcrumb read-only', () => {
    const { shell } = createShell();
    shell.setView({ view: 'run-detail', campaignName: CAMPAIGN_NAME });

    const breadcrumb = required(shell.element, '[data-role="breadcrumb"]');
    expect(queryAll(breadcrumb, 'a, button, link, [role="link"]')).toHaveLength(0);
    for (const level of queryAll(breadcrumb, '[data-role="trail-level"]')) {
      expect(level.hasAttribute('tabindex')).toBe(false);
    }
  });
});

describe('createNavigationShell announcement', () => {
  it('reuses one polite status region and writes the flat trail text', () => {
    const { shell } = createShell();

    shell.setView({ view: 'campaign-selection' });
    const announcement = required(shell.element, '[data-role="shell-announcement"]');
    expect(announcement.getAttribute('role')).toBe('status');
    expect(announcement.getAttribute('aria-live')).toBe('polite');
    expect(textOf(announcement)).toBe('Campañas');

    shell.setView({ view: 'run-detail', campaignName: CAMPAIGN_NAME });

    expect(required(shell.element, '[data-role="shell-announcement"]')).toBe(announcement);
    expect(textOf(announcement)).toBe('Campañas, Sinister Motives, Partida');
  });
});

describe('createNavigationShell content focus', () => {
  it('moves focus to the content region', () => {
    const { shell } = createShell();
    shell.setView({ view: 'run-selection', campaignName: CAMPAIGN_NAME });

    shell.focusContent();

    expect(document.activeElement).toBe(shell.content);
  });
});
