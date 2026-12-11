/**
 * Campaign-001 player and scenario controls for the shared run detail screen.
 * Every change is handed back to the host as a complete run; no persistence or
 * navigation lives in this module.
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { getHeroByHeroeId } from '../../campaign-run-detail/data/hero-catalog';
import { CAMPAIGN_001_SCENARIO_KEYS } from '../../campaign-run-detail/domain/campaign-001-scenarios';
import {
  BASIC_UPGRADES,
  EXPERIMENTAL_WEAPONS,
  RESCUED_ALLIES,
  TECH_UPGRADES,
  getBasicUpgradeLabel,
  getCatalogOption,
} from '../data/catalogs';
import { addRescuedAlly, canEditAllies, removeRescuedAlly, rescuedAlliesCountMismatch } from '../domain/allies';
import { addObligation, availableObligations, obligationLimitMessage } from '../domain/obligations';
import {
  prisonDefeatedWithRemovals,
  readScenarioData,
  updateScenarioData,
  withdrawnAllyWarnings,
} from '../domain/scenario-data';
import { currentDraftPlayer, skipDraftOption, selectDraftOption } from '../domain/upgrades';
import { revertScenario } from '../domain/reversion';
import type { RedSkullRescuedAlly } from '../domain/run-fields';

export interface DecisionHandlers {
  apply(next: CampaignRun): void;
  notify(message: string): void;
}

const NO_SELECTION = 'No seleccionar';
const NO_DATA = 'No disponible';
const ALLY_HELD_MESSAGE = 'Este aliado ya está seleccionado por otro jugador';

const REASON_MESSAGES: Readonly<Record<string, string>> = {
  DRAFT_NOT_OPEN: 'La elección no está disponible.',
  DRAFT_FINALIZED: 'La elección ya está cerrada.',
  NOT_YOUR_TURN: 'Ahora no es el turno de este jugador.',
  UNKNOWN_OPTION: 'La opción no es válida.',
  OPTION_UNAVAILABLE: 'Otro jugador ya ha elegido esa opción.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  SCENARIO_NOT_CURRENT: 'El escenario no está en curso.',
  SCENARIO_NOT_ACTIVE: 'Todavía no puedes añadir obligaciones.',
  SCENARIO_NOT_EDITABLE: 'Los datos de este escenario no son editables.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  UNKNOWN_ALLY: 'Aliado desconocido.',
  ALREADY_RESCUED: 'Ese aliado ya está rescatado por este jugador.',
  ALLY_HELD_BY_OTHER: ALLY_HELD_MESSAGE,
  NOT_RESCUED: 'Ese aliado no está rescatado por este jugador.',
  LIMIT_REACHED: 'No se pueden añadir más opciones.',
  NORMAL_DIFFICULTY: 'Las obligaciones solo existen en Experto.',
  UNKNOWN_OBLIGATION: 'Obligación desconocida.',
  DUPLICATE: 'Ese jugador ya tiene esa obligación.',
  INVALID_FIELD: 'El valor no es válido.',
  NOT_SUCCESSFUL: 'El escenario no se puede revertir.',
};

type DomainResult = { ok: true; run: CampaignRun } | { ok: false; reason: string; holder?: number };

function commit(result: DomainResult, handlers: DecisionHandlers): void {
  if (result.ok) {
    handlers.apply(result.run);
    return;
  }
  handlers.notify(REASON_MESSAGES[result.reason] ?? 'No se pudo guardar el cambio.');
}

function button(action: string, label: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.dataset.action = action;
  element.textContent = label;
  return element;
}

function field(name: string, value: string): HTMLElement {
  const element = document.createElement('span');
  element.dataset.field = name;
  element.textContent = value;
  return element;
}

function section(role: string): HTMLElement {
  const element = document.createElement('div');
  element.dataset.role = role;
  return element;
}

function checkbox(role: string, value: string, checked: boolean, disabled: boolean): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.dataset.role = role;
  if (role === 'weapon-checkbox') input.dataset.weapon = value;
  input.checked = checked;
  input.disabled = disabled;
  return input;
}

function activeScenarioIndex(run: CampaignRun): number {
  return CAMPAIGN_001_SCENARIO_KEYS.findIndex((key) => run.scenarios[key]?.status === 'CURRENT');
}

function appendUpgradeControl(
  entry: HTMLElement,
  run: CampaignRun,
  player: PlayerData,
  kind: 'TECH' | 'BASIC',
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  const isTech = kind === 'TECH';
  const fieldRole = isTech ? 'tech-upgrade' : 'basic-upgrade';
  const selectRole = isTech ? 'tech-upgrade-select' : 'basic-upgrade-select';
  const assigned = isTech ? player.techUpgrade : player.basicUpgrade?.type;
  const label = isTech
    ? (assigned === undefined ? NO_DATA : getCatalogOption(TECH_UPGRADES, assigned)?.spanishName ?? NO_DATA)
    : (player.basicUpgrade === undefined ? NO_DATA : getBasicUpgradeLabel(player.basicUpgrade.type, player.basicUpgrade.tier));
  const container = section(fieldRole);
  container.append(field(fieldRole, label));

  const draft = isTech ? run.drafts?.techUpgrade : run.drafts?.basicUpgrade;
  const options = isTech ? TECH_UPGRADES : BASIC_UPGRADES;
  const select = document.createElement('select');
  select.dataset.role = selectRole;
  select.setAttribute('aria-label', isTech ? 'Mejora de Tecnología' : 'Mejora básica');
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = NO_SELECTION;
  select.append(placeholder);
  for (const option of options) {
    const taken = draft
      ? Object.values(draft.resolutions).some(
          (resolution) => resolution.status === 'SELECTED' && resolution.value === option.key,
        )
      : false;
    if (taken) continue;
    const choice = document.createElement('option');
    choice.value = option.key;
    choice.textContent = isTech
      ? option.spanishName
      : BASIC_UPGRADES.find((candidate) => candidate.key === option.key)?.basicLabel ?? option.spanishName;
    select.append(choice);
  }
  select.disabled = readOnly || draft === undefined || draft.finalized || currentDraftPlayer(run, kind) !== player.playerNumber;
  select.addEventListener('change', () => {
    const result =
      select.value === ''
        ? skipDraftOption(run, kind, player.playerNumber)
        : selectDraftOption(run, kind, player.playerNumber, select.value);
    commit(result, handlers);
  });
  container.append(select);
  entry.append(container);
}

function appendObligationControl(
  entry: HTMLElement,
  run: CampaignRun,
  player: PlayerData,
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  if (run.campaignDifficulty !== 'EXPERT' || activeScenarioIndex(run) < 1) return;

  const container = section('obligation-panel');
  for (const option of availableObligations(run, player.playerNumber)) {
    if (option.assigned) container.append(field('obligation', option.spanishName));
  }

  const limit = obligationLimitMessage(run, player.playerNumber);
  if (limit !== undefined) {
    container.append(field('obligation-limit', limit));
  } else {
    const add = button('add-obligation', 'Aleatorio');
    add.disabled = readOnly;
    add.addEventListener('click', () => {
      const popup = section('obligation-popup');
      for (const option of availableObligations(run, player.playerNumber)) {
        const choice = button('select-obligation', option.spanishName);
        choice.dataset.obligation = option.key;
        choice.dataset.assigned = String(option.assigned);
        choice.disabled = option.assigned || readOnly;
        choice.addEventListener('click', () => {
          commit(addObligation(run, player.playerNumber, option.key, getHeroByHeroeId), handlers);
        });
        popup.append(choice);
      }
      const close = button('close-obligation-popup', 'Cerrar');
      close.addEventListener('click', () => popup.remove());
      popup.append(close);
      container.append(popup);
    });
    container.append(add);
  }
  entry.append(container);
}

function appendAllyControl(
  entry: HTMLElement,
  run: CampaignRun,
  player: PlayerData,
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  const container = section('rescued-ally');
  const held = player.rescuedAlly ?? [];
  const names = held
    .map((ally) => getCatalogOption(RESCUED_ALLIES, ally)?.spanishName ?? ally)
    .join(', ');
  container.append(field('rescued-ally', names === '' ? NO_DATA : names));

  const editable = !readOnly && canEditAllies(run);
  for (const ally of RESCUED_ALLIES) {
    const holder = run.players.find(
      (candidate) => candidate.playerNumber !== player.playerNumber && candidate.rescuedAlly?.includes(ally.key),
    );
    const input = checkbox(
      'rescued-ally-checkbox',
      ally.key,
      held.includes(ally.key),
      !editable || holder !== undefined,
    );
    input.dataset.ally = ally.key;
    input.setAttribute('aria-label', ally.spanishName);
    input.addEventListener('change', () => {
      const result = input.checked
        ? addRescuedAlly(run, player.playerNumber, ally.key as RedSkullRescuedAlly)
        : removeRescuedAlly(run, player.playerNumber, ally.key as RedSkullRescuedAlly);
      commit(result, handlers);
    });
    const label = document.createElement('label');
    label.append(input, document.createTextNode(ally.spanishName));
    container.append(label);
    if (holder !== undefined) {
      input.title = 'Este aliado ya está seleccionado por otro jugador';
      container.append(field('ally-conflict', 'Este aliado ya está seleccionado por otro jugador'));
    }
  }

  if (rescuedAlliesCountMismatch(run)) {
    container.append(field('ally-count-warning', 'El número de aliados rescatados no coincide con la lista.'));
  }
  entry.append(container);
}

export function appendPlayerControls(
  entry: HTMLElement,
  run: CampaignRun,
  player: PlayerData,
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  appendUpgradeControl(entry, run, player, 'TECH', readOnly, handlers);
  if (run.campaignId === '001') {
    appendUpgradeControl(entry, run, player, 'BASIC', readOnly, handlers);
  }
  appendAllyControl(entry, run, player, readOnly, handlers);
  appendObligationControl(entry, run, player, readOnly, handlers);
}

function appendWeaponControl(sectionElement: HTMLElement, run: CampaignRun, key: string, readOnly: boolean, handlers: DecisionHandlers): void {
  const data = readScenarioData(run.scenarios[key]);
  for (const weapon of EXPERIMENTAL_WEAPONS) {
    const input = checkbox('weapon-checkbox', weapon.key, data.experimentalWeaponsAdded.includes(weapon.key), readOnly);
    input.setAttribute('aria-label', weapon.spanishName);
    input.addEventListener('change', () => {
      const next = input.checked
        ? [...data.experimentalWeaponsAdded, weapon.key]
        : data.experimentalWeaponsAdded.filter((candidate) => candidate !== weapon.key);
      commit(updateScenarioData(run, key, { experimentalWeaponsAdded: next }), handlers);
    });
    const label = document.createElement('label');
    label.append(input, document.createTextNode(weapon.spanishName));
    sectionElement.append(label);
  }
}

function appendPlayerGroup(
  sectionElement: HTMLElement,
  run: CampaignRun,
  key: string,
  role: string,
  values: number[],
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  for (const player of run.players) {
    const input = checkbox(role, String(player.playerNumber), values.includes(player.playerNumber), readOnly);
    input.dataset.player = String(player.playerNumber);
    input.setAttribute('aria-label', player.heroeName);
    input.addEventListener('change', () => {
      const next = input.checked
        ? [...values, player.playerNumber]
        : values.filter((candidate) => candidate !== player.playerNumber);
      commit(updateScenarioData(run, key, { [role === 'hero-mode' ? 'playersEndedInHeroMode' : 'playersEngagedWithEnemy']: next }), handlers);
    });
    const label = document.createElement('label');
    label.append(input, document.createTextNode(player.heroeName));
    sectionElement.append(label);
  }
}

function appendScenario4Control(sectionElement: HTMLElement, run: CampaignRun, key: string, readOnly: boolean, handlers: DecisionHandlers): void {
  const data = readScenarioData(run.scenarios[key]);

  const prisonLabel = document.createElement('label');
  const prison = checkbox('hydra-prison-defeated', '', data.hydraPrisonDefeated, readOnly);
  prison.addEventListener('change', () => {
    commit(updateScenarioData(run, key, { hydraPrisonDefeated: prison.checked }), handlers);
  });
  prisonLabel.append(prison, document.createTextNode('Cárcel de Hydra derrotada'));
  sectionElement.append(prisonLabel);

  appendPlayerGroup(sectionElement, run, key, 'hero-mode', data.playersEndedInHeroMode, readOnly, handlers);
  appendPlayerGroup(sectionElement, run, key, 'engaged-enemy', data.playersEngagedWithEnemy, readOnly, handlers);

  for (const ally of RESCUED_ALLIES) {
    const input = checkbox('removed-ally', ally.key, data.alliesRemovedFromCampaign.includes(ally.key), readOnly || data.hydraPrisonDefeated);
    input.dataset.ally = ally.key;
    input.setAttribute('aria-label', ally.spanishName);
    input.addEventListener('change', () => {
      const next = input.checked
        ? [...data.alliesRemovedFromCampaign, ally.key]
        : data.alliesRemovedFromCampaign.filter((candidate) => candidate !== ally.key);
      commit(updateScenarioData(run, key, { alliesRemovedFromCampaign: next }), handlers);
    });
    const label = document.createElement('label');
    label.append(input, document.createTextNode(ally.spanishName));
    sectionElement.append(label);
  }

  for (const ally of withdrawnAllyWarnings(run)) {
    const name = getCatalogOption(RESCUED_ALLIES, ally)?.spanishName ?? ally;
    sectionElement.append(field('removed-ally-conflict', `${name} queda eliminada el resto de la campaña.`));
  }
  if (prisonDefeatedWithRemovals(run)) {
    sectionElement.append(
      field('defeated-with-removals', 'La cárcel está derrotada; la lista de aliados eliminados se ha vaciado.'),
    );
  }
}

export function appendScenarioControls(
  row: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  const activeIndex = activeScenarioIndex(run);
  if (scenarioKey === 'scenario5' && activeIndex >= 0) {
    const engaged = readScenarioData(run.scenarios.scenario4).playersEngagedWithEnemy;
    if (run.campaignDifficulty === 'EXPERT' && engaged.length > 0) {
      const names = run.players
        .filter((player) => engaged.includes(player.playerNumber))
        .map((player) => player.heroeName)
        .join(', ');
      row.append(field('expert-engagement-notice', `Enfrentados en Escenario 4: ${names}`));
    }
  }

  const status = run.scenarios[scenarioKey]?.status;
  const editable = status === 'CURRENT' || status === 'SUCCESSFUL';
  if (!editable) return;

  const container = section('scenario-data');
  const data = readScenarioData(run.scenarios[scenarioKey]);

  if (scenarioKey === 'scenario1') {
    appendWeaponControl(container, run, scenarioKey, readOnly, handlers);
  }

  if (scenarioKey === 'scenario2') {
    const label = document.createElement('label');
    label.textContent = 'Contadores de retraso';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.dataset.role = 'delay-counter';
    input.setAttribute('aria-label', 'Contadores de retraso');
    input.value = String(data.delayCountersOnMainScheme);
    input.disabled = readOnly;
    input.addEventListener('change', () => {
      commit(updateScenarioData(run, scenarioKey, { delayCountersOnMainScheme: Number(input.value) }), handlers);
    });
    label.append(input);
    container.append(label);
  }

  if (scenarioKey === 'scenario3') {
    const label = document.createElement('label');
    label.textContent = 'Aliados rescatados';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.dataset.role = 'rescued-allies-count';
    input.setAttribute('aria-label', 'Número de aliados rescatados');
    input.value = String(data.rescuedAlliesCount);
    input.disabled = readOnly;
    input.addEventListener('change', () => {
      commit(updateScenarioData(run, scenarioKey, { rescuedAlliesCount: Number(input.value) }), handlers);
    });
    label.append(input);
    container.append(label);
    if (rescuedAlliesCountMismatch(run)) {
      container.append(field('ally-count-warning', 'El número de aliados rescatados no coincide con la lista.'));
    }
  }

  if (scenarioKey === 'scenario4') {
    appendScenario4Control(container, run, scenarioKey, readOnly, handlers);
  }

  row.append(container);
}

export function appendReversionControls(
  row: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: DecisionHandlers,
): void {
  if (run.status !== 'IN_PROGRESS' || run.scenarios[scenarioKey]?.status !== 'SUCCESSFUL') return;

  const reopen = button('revert-scenario', 'Reabrir escenario');
  reopen.dataset.scenario = scenarioKey;
  reopen.dataset.target = 'CURRENT';
  reopen.addEventListener('click', () => commit(revertScenario(run, scenarioKey, 'CURRENT'), handlers));

  const revert = button('revert-scenario', 'Revertir a pendiente');
  revert.dataset.scenario = scenarioKey;
  revert.dataset.target = 'PENDING';
  revert.addEventListener('click', () => commit(revertScenario(run, scenarioKey, 'PENDING'), handlers));

  row.append(reopen, revert);
}
