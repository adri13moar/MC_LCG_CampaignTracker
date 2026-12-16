import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TrailDestination, TrailInput } from '../domain/trail';
import { createNavigationShell } from './navigation-shell';
import type { NavigationShell } from './navigation-shell';

const BREADCRUMB_LABEL = 'Ruta de navegación';
const HOME_LABEL = 'Inicio';
const CAMPAIGNS_LABEL = 'Campañas';
const CAMPAIGN_NAME = 'Sinister Motives';
const RUN_DETAIL_LABEL = 'Partida';
const RUN_CREATION_LABEL = 'Nueva partida';
const MY_RUNS_LABEL = 'Mis partidas';
const STATISTICS_LABEL = 'Estadísticas';
const BACKUP_LABEL = 'Copia de seguridad';

let mounted: HTMLElement | null = null;

interface MountedShell {
  shell: NavigationShell;
  onNavigate: ReturnType<typeof vi.fn<(destination: TrailDestination) => void>>;
}

interface ExpectedLevel {
  readonly label: string;
  readonly destination?: TrailDestination;
}

function createShell(): MountedShell {
  const onNavigate = vi.fn<(destination: TrailDestination) => void>();
  const shell = createNavigationShell({ onNavigate });
  document.body.append(shell.element);
  mounted = shell.element;
  return { shell, onNavigate };
}

function showView(shell: NavigationShell, input: TrailInput): void {
  shell.setView(input);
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

function trailLevels(shell: NavigationShell): HTMLElement[] {
  return queryAll(shell.element, '[data-role="trail-level"]');
}

function trailButtons(shell: NavigationShell): HTMLButtonElement[] {
  return queryAll(shell.element, 'button.trail-level__button') as HTMLButtonElement[];
}

function accessibleName(element: HTMLElement): string {
  return (element.getAttribute('aria-label') ?? textOf(element)).trim();
}

function expectTrail(shell: NavigationShell, expected: readonly ExpectedLevel[]): void {
  const breadcrumb = required(shell.element, '[data-role="breadcrumb"]');
  expect(breadcrumb.tagName).toBe('NAV');
  expect(breadcrumb.getAttribute('aria-label')).toBe(BREADCRUMB_LABEL);

  const levels = trailLevels(shell);
  expect(levels).toHaveLength(expected.length);
  expect(levels.map(textOf).map((text) => text.trim())).toEqual(
    expected.map((level) => level.label),
  );

  expected.forEach((expectedLevel, index) => {
    const level = levels[index];
    expect(breadcrumb.contains(level)).toBe(true);
    expect(level.tagName).toBe('LI');
    expect(level.classList.contains('trail-level')).toBe(true);
    expect(level.dataset.role).toBe('trail-level');
    expect(textOf(level).trim()).toBe(expectedLevel.label);

    const buttons = queryAll(level, 'button');
    if (expectedLevel.destination === undefined) {
      expect(level.getAttribute('aria-current')).toBe('page');
      expect(buttons).toHaveLength(0);
      expect(queryAll(level, 'button, a, [role="button"], [role="link"]')).toHaveLength(0);
      expect(level.hasAttribute('data-destination')).toBe(false);
      expect(queryAll(level, '[data-destination]')).toHaveLength(0);
      return;
    }

    expect(level.hasAttribute('aria-current')).toBe(false);
    expect(buttons).toHaveLength(1);

    const button = buttons[0] as HTMLButtonElement;
    expect(button.tagName).toBe('BUTTON');
    expect(button.type).toBe('button');
    expect(button.classList.contains('trail-level__button')).toBe(true);
    expect(button.getAttribute('data-destination')).toBe(expectedLevel.destination);
    expect(textOf(button).trim()).toBe(expectedLevel.label);
    expect(accessibleName(button)).toBe(expectedLevel.label);
    const destinations = queryAll(level, '[data-destination]');
    expect(destinations).toHaveLength(1);
    expect(destinations[0]).toBe(button);
  });
}

function clickTrailButtons(
  shell: NavigationShell,
  onNavigate: MountedShell['onNavigate'],
  destinations: readonly TrailDestination[],
): void {
  const buttons = trailButtons(shell);
  expect(buttons).toHaveLength(destinations.length);

  destinations.forEach((destination, index) => {
    const callCount = onNavigate.mock.calls.length;
    buttons[index].click();
    expect(onNavigate).toHaveBeenCalledTimes(callCount + 1);
    expect(onNavigate).toHaveBeenLastCalledWith(destination);
  });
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

describe('createNavigationShell back control removal', () => {
  it('never renders a back control in any view', () => {
    const { shell } = createShell();
    const inputs: readonly TrailInput[] = [
      { view: 'main-menu' },
      { view: 'campaign-selection' },
      { view: 'my-runs' },
      { view: 'statistics' },
      { view: 'backup' },
      { view: 'run-selection', campaignName: CAMPAIGN_NAME },
      { view: 'run-selection' },
      { view: 'run-detail', campaignName: CAMPAIGN_NAME },
      { view: 'run-detail', campaignName: '   ' },
      { view: 'run-creation', campaignName: CAMPAIGN_NAME },
      { view: 'run-creation' },
    ];

    for (const input of inputs) {
      showView(shell, input);
      expect(query(shell.element, '[data-action="back"]')).toBeNull();
      expect(query(shell.element, '.navigation-shell__back')).toBeNull();
    }
  });
});

describe('createNavigationShell trail controls', () => {
  it('renders only the current Inicio level and no activatable level on the main menu', () => {
    const { shell } = createShell();
    showView(shell, { view: 'main-menu' });

    expectTrail(shell, [{ label: HOME_LABEL }]);

    const breadcrumb = required(shell.element, '[data-role="breadcrumb"]');
    expect(trailButtons(shell)).toHaveLength(0);
    expect(queryAll(breadcrumb, 'button, a, [role="button"], [role="link"]')).toHaveLength(0);
    expect(queryAll(breadcrumb, '[data-destination]')).toHaveLength(0);
    expect(trailLevels(shell)[0].getAttribute('aria-current')).toBe('page');
  });

  it('makes Inicio activatable to the main menu on campaign selection', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'campaign-selection' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu']);
  });

  it('makes Inicio activatable to the main menu on my runs', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'my-runs' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: MY_RUNS_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu']);
  });

  it('makes Inicio activatable to the main menu on statistics', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'statistics' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: STATISTICS_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu']);
  });

  it('makes Inicio activatable to the main menu on backup', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'backup' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: BACKUP_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu']);
  });

  it('links Inicio and Campañas and keeps the campaign as current on run selection', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'run-selection', campaignName: CAMPAIGN_NAME });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL, destination: 'campaign-selection' },
      { label: CAMPAIGN_NAME },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu', 'campaign-selection']);
  });

  it('omits the campaign level for run selection when the campaign name is blank', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'run-selection', campaignName: '   ' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu']);
  });

  it('links every ancestor and keeps Partida current on run detail', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'run-detail', campaignName: CAMPAIGN_NAME });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL, destination: 'campaign-selection' },
      { label: CAMPAIGN_NAME, destination: 'run-selection' },
      { label: RUN_DETAIL_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu', 'campaign-selection', 'run-selection']);
  });

  it('links every ancestor and keeps Nueva partida current on run creation', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'run-creation', campaignName: CAMPAIGN_NAME });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL, destination: 'campaign-selection' },
      { label: CAMPAIGN_NAME, destination: 'run-selection' },
      { label: RUN_CREATION_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu', 'campaign-selection', 'run-selection']);
  });

  it('keeps every remaining ancestor activatable when the campaign level is omitted for run detail', () => {
    const { shell, onNavigate } = createShell();
    showView(shell, { view: 'run-detail', campaignName: ' ' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL, destination: 'campaign-selection' },
      { label: RUN_DETAIL_LABEL },
    ]);
    clickTrailButtons(shell, onNavigate, ['main-menu', 'campaign-selection']);
  });

  it('keeps every remaining ancestor activatable when the campaign level is omitted for run creation', () => {
    const { shell } = createShell();
    showView(shell, { view: 'run-creation' });

    expectTrail(shell, [
      { label: HOME_LABEL, destination: 'main-menu' },
      { label: CAMPAIGNS_LABEL, destination: 'campaign-selection' },
      { label: RUN_CREATION_LABEL },
    ]);
  });

  it('marks only the current level as current across views', () => {
    const { shell } = createShell();
    const inputs: readonly TrailInput[] = [
      { view: 'main-menu' },
      { view: 'campaign-selection' },
      { view: 'my-runs' },
      { view: 'statistics' },
      { view: 'backup' },
      { view: 'run-selection', campaignName: CAMPAIGN_NAME },
      { view: 'run-detail', campaignName: CAMPAIGN_NAME },
      { view: 'run-creation', campaignName: CAMPAIGN_NAME },
      { view: 'run-detail' },
    ];

    for (const input of inputs) {
      showView(shell, input);
      const levels = trailLevels(shell);
      expect(levels.length).toBeGreaterThan(0);
      levels.forEach((level, index) => {
        if (index === levels.length - 1) {
          expect(level.getAttribute('aria-current')).toBe('page');
        } else {
          expect(level.hasAttribute('aria-current')).toBe(false);
        }
      });
    }
  });
});

describe('createNavigationShell announcement', () => {
  it('reuses one polite status region and writes the flat trail text', () => {
    const { shell } = createShell();

    showView(shell, { view: 'main-menu' });
    const announcement = required(shell.element, '[data-role="shell-announcement"]');
    expect(announcement.getAttribute('role')).toBe('status');
    expect(announcement.getAttribute('aria-live')).toBe('polite');
    expect(textOf(announcement)).toBe(HOME_LABEL);

    showView(shell, { view: 'campaign-selection' });
    expect(required(shell.element, '[data-role="shell-announcement"]')).toBe(announcement);
    expect(textOf(announcement)).toBe('Inicio, Campañas');

    showView(shell, { view: 'run-detail', campaignName: CAMPAIGN_NAME });

    expect(required(shell.element, '[data-role="shell-announcement"]')).toBe(announcement);
    expect(textOf(announcement)).toBe('Inicio, Campañas, Sinister Motives, Partida');
  });
});

describe('createNavigationShell content focus', () => {
  it('moves focus to the content region', () => {
    const { shell } = createShell();
    showView(shell, { view: 'run-selection', campaignName: CAMPAIGN_NAME });

    shell.focusContent();

    expect(document.activeElement).toBe(shell.content);
  });
});
