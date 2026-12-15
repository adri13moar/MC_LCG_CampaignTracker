import { buildTrail, trailAnnouncement } from '../domain/trail';
import type { ShellView, TrailInput } from '../domain/trail';

const BACK_LABEL = 'Volver';
const BREADCRUMB_LABEL = 'Ruta de navegación';

const BACK_VISIBLE_VIEWS: ReadonlySet<ShellView> = new Set<ShellView>([
  'my-runs',
  'statistics',
  'backup',
  'campaign-selection',
  'run-selection',
  'run-detail',
]);

export interface NavigationShellDeps {
  readonly onBack: () => void;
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

  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'navigation-shell__back';
  backButton.dataset.action = 'back';
  backButton.textContent = BACK_LABEL;
  backButton.addEventListener('click', () => deps.onBack());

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

  function renderTrail(input: TrailInput): void {
    const levels = buildTrail(input);

    trailList.replaceChildren(
      ...levels.map((level) => {
        const item = document.createElement('li');
        item.className = 'trail-level';
        item.dataset.role = 'trail-level';
        item.textContent = level.label;
        if (level.current) item.setAttribute('aria-current', 'page');
        return item;
      }),
    );

    announcement.textContent = trailAnnouncement(levels);
  }

  function setBackVisible(visible: boolean): void {
    if (!visible) {
      backButton.remove();
      return;
    }
    if (backButton.parentElement !== header) header.prepend(backButton);
  }

  function setView(input: TrailInput): void {
    renderTrail(input);
    setBackVisible(BACK_VISIBLE_VIEWS.has(input.view));
  }

  function focusContent(): void {
    content.focus({ preventScroll: true });
  }

  return { element, content, setView, focusContent };
}
