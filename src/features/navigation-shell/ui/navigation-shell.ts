import { buildTrail, trailAnnouncement } from '../domain/trail';
import type { TrailDestination, TrailInput, TrailLevel } from '../domain/trail';

const BREADCRUMB_LABEL = 'Ruta de navegación';

export interface NavigationShellDeps {
  readonly onNavigate: (destination: TrailDestination) => void;
}

export interface NavigationShell {
  readonly element: HTMLElement;
  readonly content: HTMLElement;
  setView(input: TrailInput): void;
  focusContent(): void;
}

export function createNavigationShell(deps: NavigationShellDeps): NavigationShell {
  const element = document.createElement('div');
  element.className = 'navigation-shell';

  const header = document.createElement('header');
  header.className = 'navigation-shell__header';
  header.dataset.role = 'navigation-shell';

  const breadcrumb = document.createElement('nav');
  breadcrumb.className = 'navigation-shell__breadcrumb';
  breadcrumb.dataset.role = 'breadcrumb';
  breadcrumb.setAttribute('aria-label', BREADCRUMB_LABEL);

  const trailList = document.createElement('ol');
  trailList.className = 'navigation-shell__trail';
  breadcrumb.append(trailList);

  // The live region is created once; later views only update its text.
  const announcement = document.createElement('div');
  announcement.className = 'navigation-shell__announcement';
  announcement.dataset.role = 'shell-announcement';
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', 'polite');

  header.append(breadcrumb, announcement);

  const content = document.createElement('main');
  content.className = 'navigation-shell__content';
  content.dataset.role = 'view-content';
  content.tabIndex = -1;

  element.append(header, content);

  function renderLevel(level: TrailLevel): HTMLLIElement {
    const item = document.createElement('li');
    item.className = 'trail-level';
    item.dataset.role = 'trail-level';

    if (level.current) {
      item.textContent = level.label;
      item.setAttribute('aria-current', 'page');
      return item;
    }

    const destination = level.destination;
    if (destination === undefined) {
      item.textContent = level.label;
      return item;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'trail-level__button';
    button.dataset.destination = destination;
    button.textContent = level.label;
    button.addEventListener('click', () => deps.onNavigate(destination));
    item.append(button);
    return item;
  }

  function setView(input: TrailInput): void {
    const levels = buildTrail(input);

    trailList.replaceChildren(...levels.map(renderLevel));

    announcement.textContent = trailAnnouncement(levels);
  }

  function focusContent(): void {
    content.focus({ preventScroll: true });
  }

  return { element, content, setView, focusContent };
}
