import { manifestData } from '../../../pwa/manifest-data';

export interface MainMenuScreenDeps {
  readonly onSelectCampaigns: () => void;
}

export interface MainMenuScreen {
  readonly element: HTMLElement;
}

const NAV_LABEL = 'Menú principal';
const UNAVAILABLE_STATUS_LABEL = 'Próximamente';

type MenuAction = 'open-runs' | 'open-statistics' | 'open-campaigns';

interface MenuEntry {
  readonly action: MenuAction;
  readonly label: string;
  readonly available: boolean;
}

const MENU_ENTRIES: readonly MenuEntry[] = [
  { action: 'open-runs', label: 'Mis partidas', available: false },
  { action: 'open-statistics', label: 'Estadísticas', available: false },
  { action: 'open-campaigns', label: 'Campañas', available: true },
];

function createMenuEntry(
  entry: MenuEntry,
  deps: MainMenuScreenDeps,
): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'main-menu__item';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'main-menu__card';
  button.dataset.action = entry.action;

  const label = document.createElement('span');
  label.className = 'main-menu__label';
  label.textContent = entry.label;
  button.append(label);

  if (entry.available) {
    button.addEventListener('click', () => deps.onSelectCampaigns());
  } else {
    // aria-disabled keeps the entry focusable and still exposes the status text.
    button.setAttribute('aria-disabled', 'true');

    const status = document.createElement('span');
    status.className = 'main-menu__status';
    status.textContent = UNAVAILABLE_STATUS_LABEL;
    button.append(status);
  }

  item.append(button);
  return item;
}

export function createMainMenuScreen(
  deps: MainMenuScreenDeps,
): MainMenuScreen {
  const element = document.createElement('section');
  element.className = 'main-menu';
  element.dataset.role = 'main-menu';

  const heading = document.createElement('h1');
  heading.className = 'main-menu__title';
  heading.textContent = manifestData.name;

  const nav = document.createElement('nav');
  nav.className = 'main-menu__nav';
  nav.dataset.role = 'main-menu-nav';
  nav.setAttribute('aria-label', NAV_LABEL);

  const list = document.createElement('ul');
  list.className = 'main-menu__list';

  for (const entry of MENU_ENTRIES) {
    list.append(createMenuEntry(entry, deps));
  }

  nav.append(list);
  element.append(heading, nav);

  return { element };
}
