/**
 * Campaign-001 player and scenario controls for the shared run detail screen.
 * Every change is handed back to the host as a complete run; no persistence or
 * navigation lives in this module.
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { getHeroByHeroeId } from '../../campaign-run-detail/data/hero-catalog';
import { CAMPAIGN_001_SCENARIO_KEYS } from '../domain/scenarios';
import {
  BASIC_UPGRADES,
  EXPERIMENTAL_WEAPONS,
  RESCUED_ALLIES,
  TECH_UPGRADES,
  getBasicUpgradeLabel,
  getCatalogOption,
} from '../data/catalogs';
import { addRescuedAlly, removeRescuedAlly, rescuedAlliesCountMismatch } from '../domain/allies';
import { availableObligations, obligationLimitMessage } from '../domain/obligations';
import {
  prisonDefeatedWithRemovals,
  readScenarioData,
  updateScenarioData,
  withdrawnAllyWarnings,
} from '../domain/scenario-data';
import { signatureAllyRemovalOptions } from '../domain/signature-ally';
import type { HeroSignatureAllyLookup } from '../domain/signature-ally';
import { currentDraftPlayer, skipDraftOption, selectDraftOption } from '../domain/upgrades';
import { revertScenario } from '../domain/reversion';
import type { RedSkullRescuedAlly } from '../domain/run-fields';
import { scenarioFieldset, scenarioInstruction } from '../../campaign-run-detail/ui/scenario-option-groups';

export interface DecisionHandlers {
  apply(next: CampaignRun): void | Promise<boolean>;
  notify(message: string): void;
}

const NO_SELECTION = 'No seleccionar';
const NO_DATA = 'No disponible';
const ALLY_HELD_MESSAGE = 'Este aliado ya está seleccionado por otro jugador';
const ALLY_COUNT_WARNING_MESSAGE = 'El número de aliados rescatados no coincide con la lista.';
const PRISON_CLEARED_MESSAGE = 'La cárcel está derrotada; la lista de aliados eliminados se ha vaciado.';
const WITHDRAWN_ALLY_SUFFIX = 'queda eliminada el resto de la campaña.';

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
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  UNKNOWN_OBLIGATION: 'Obligación desconocida.',
  DUPLICATE: 'Ese jugador ya tiene esa obligación.',
  INVALID_FIELD: 'El valor no es válido.',
  NOT_SUCCESSFUL: 'El escenario no se puede revertir.',
};

type DomainResult = { ok: true; run: CampaignRun } | { ok: false; reason: string; holder?: number };

function commit(result: DomainResult, handlers: DecisionHandlers): void {
  if (result.ok) {
    void handlers.apply(result.run);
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

function notice(role: string, text: string): HTMLElement {
  const element = section(role);
  element.textContent = text;
  return element;
}

function instruction(text: string): HTMLElement {
  return scenarioInstruction(text);
}

function fieldsetGroup(role: string, legendText: string): HTMLFieldSetElement {
  return scenarioFieldset(role, legendText);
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
  if (draft !== undefined) {
    const options = isTech ? TECH_UPGRADES : BASIC_UPGRADES;
    const select = document.createElement('select');
    select.dataset.role = selectRole;
    select.setAttribute('aria-label', isTech ? 'Mejora de Tecnología' : 'Mejora básica');
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = NO_SELECTION;
    select.append(placeholder);
    for (const option of options) {
      const taken = Object.values(draft.resolutions).some(
        (resolution) => resolution.status === 'SELECTED' && resolution.value === option.key,
      );
      if (taken) continue;
      const choice = document.createElement('option');
      choice.value = option.key;
      choice.textContent = isTech
        ? option.spanishName
        : BASIC_UPGRADES.find((candidate) => candidate.key === option.key)?.basicLabel ?? option.spanishName;
      select.append(choice);
    }
    select.disabled = readOnly || draft.finalized || currentDraftPlayer(run, kind) !== player.playerNumber;
    select.addEventListener('change', () => {
      const result =
        select.value === ''
          ? skipDraftOption(run, kind, player.playerNumber)
          : selectDraftOption(run, kind, player.playerNumber, select.value);
      commit(result, handlers);
    });
    container.append(select);
  }
  entry.append(container);
}

function appendObligationControl(entry: HTMLElement, run: CampaignRun, player: PlayerData): void {
  if (run.campaignDifficulty !== 'EXPERT') return;

  const container = section('obligation-panel');
  for (const option of availableObligations(run, player.playerNumber)) {
    if (option.assigned) container.append(field('obligation', option.spanishName));
  }

  const limit = obligationLimitMessage(run, player.playerNumber);
  if (limit !== undefined) {
    container.append(field('obligation-limit', limit));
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
  appendObligationControl(entry, run, player);
}

function appendWeaponOptions(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: DecisionHandlers,
): void {
  const data = readScenarioData(run.scenarios[scenarioKey]);
  const group = fieldsetGroup('experimental-weapons-group', 'Armas experimentales');
  group.append(
    instruction('Marca cada accesorio de Armas experimentales que haya entrado en juego durante el escenario.'),
  );
  for (const weapon of EXPERIMENTAL_WEAPONS) {
    const input = checkbox('weapon-checkbox', weapon.key, data.experimentalWeaponsAdded.includes(weapon.key), false);
    input.setAttribute('aria-label', weapon.spanishName);
    input.addEventListener('change', () => {
      const next = input.checked
        ? [...data.experimentalWeaponsAdded, weapon.key]
        : data.experimentalWeaponsAdded.filter((candidate) => candidate !== weapon.key);
      commit(updateScenarioData(run, scenarioKey, { experimentalWeaponsAdded: next }), handlers);
    });
    const label = document.createElement('label');
    label.append(input, document.createTextNode(weapon.spanishName));
    group.append(label);
  }
  container.append(group);
}

function appendDelayCounterOption(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: DecisionHandlers,
): void {
  const data = readScenarioData(run.scenarios[scenarioKey]);
  const group = fieldsetGroup('delay-counter-group', 'Contadores de retraso');
  group.append(
    instruction('Indica cuántos contadores de retraso quedan en el plan principal al ganar el escenario.'),
  );
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.dataset.role = 'delay-counter';
  input.setAttribute('aria-label', 'Contadores de retraso');
  input.value = String(data.delayCountersOnMainScheme);
  input.addEventListener('change', () => {
    commit(updateScenarioData(run, scenarioKey, { delayCountersOnMainScheme: Number(input.value) }), handlers);
  });
  group.append(input);
  container.append(group);
}

function appendRescuedAllyOptions(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: DecisionHandlers,
): void {
  const data = readScenarioData(run.scenarios[scenarioKey]);

  const countGroup = fieldsetGroup('rescued-allies-count-group', 'Aliados rescatados');
  countGroup.append(
    instruction(
      'Marca los aliados del conjunto de encuentro del Supervisor que rescató cada jugador. El total debe coincidir con la lista.',
    ),
  );
  const count = document.createElement('input');
  count.type = 'number';
  count.min = '0';
  count.dataset.role = 'rescued-allies-count';
  count.setAttribute('aria-label', 'Número de aliados rescatados');
  count.value = String(data.rescuedAlliesCount);
  count.addEventListener('change', () => {
    commit(updateScenarioData(run, scenarioKey, { rescuedAlliesCount: Number(count.value) }), handlers);
  });
  countGroup.append(count);
  container.append(countGroup);

  for (const player of run.players) {
    const group = fieldsetGroup('rescued-ally', `J${player.playerNumber} — ${player.heroeName}`);
    group.dataset.player = String(player.playerNumber);
    const held = player.rescuedAlly ?? [];
    for (const ally of RESCUED_ALLIES) {
      const holder = run.players.find(
        (candidate) => candidate.playerNumber !== player.playerNumber && candidate.rescuedAlly?.includes(ally.key),
      );
      const input = checkbox('rescued-ally-checkbox', ally.key, held.includes(ally.key), holder !== undefined);
      input.dataset.ally = ally.key;
      input.setAttribute('aria-label', ally.spanishName);
      if (holder !== undefined) {
        input.title = ALLY_HELD_MESSAGE;
      }
      input.addEventListener('change', () => {
        const result = input.checked
          ? addRescuedAlly(run, player.playerNumber, ally.key as RedSkullRescuedAlly)
          : removeRescuedAlly(run, player.playerNumber, ally.key as RedSkullRescuedAlly);
        commit(result, handlers);
      });
      const label = document.createElement('label');
      label.append(input, document.createTextNode(ally.spanishName));
      group.append(label);
      if (holder !== undefined) {
        group.append(notice('ally-conflict', ALLY_HELD_MESSAGE));
      }
    }
    container.append(group);
  }

  if (rescuedAlliesCountMismatch(run)) {
    container.append(notice('ally-count-warning', ALLY_COUNT_WARNING_MESSAGE));
  }
}

function appendPlayerGroup(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  role: 'hero-mode' | 'engaged-enemy',
  values: number[],
  handlers: DecisionHandlers,
): void {
  const heroMode = role === 'hero-mode';
  const group = fieldsetGroup(
    heroMode ? 'hero-mode-group' : 'engaged-enemy-group',
    heroMode ? 'Jugadores que acabaron en modo Héroe' : 'Jugadores enfrentados a un esbirro',
  );
  group.append(
    instruction(
      heroMode
        ? 'Marca los jugadores que acabaron el escenario con su identidad de Héroe activa.'
        : 'Marca cada jugador que estuviera enfrentado a un enemigo al ganar. En Experto, recibirá una carta de encuentro en la preparación del escenario 5.',
    ),
  );
  for (const player of run.players) {
    const input = checkbox(role, String(player.playerNumber), values.includes(player.playerNumber), false);
    input.dataset.player = String(player.playerNumber);
    input.setAttribute('aria-label', player.heroeName);
    input.addEventListener('change', () => {
      const next = input.checked
        ? [...values, player.playerNumber]
        : values.filter((candidate) => candidate !== player.playerNumber);
      const patch = heroMode ? { playersEndedInHeroMode: next } : { playersEngagedWithEnemy: next };
      commit(updateScenarioData(run, scenarioKey, patch), handlers);
    });
    const label = document.createElement('label');
    label.append(input, document.createTextNode(player.heroeName));
    group.append(label);
  }
  container.append(group);
}

function appendScenario4Notices(container: HTMLElement, run: CampaignRun): void {
  for (const ally of withdrawnAllyWarnings(run)) {
    const name = getCatalogOption(RESCUED_ALLIES, ally)?.spanishName ?? ally;
    container.append(field('removed-ally-conflict', `${name} ${WITHDRAWN_ALLY_SUFFIX}`));
  }
  if (prisonDefeatedWithRemovals(run)) {
    container.append(field('defeated-with-removals', PRISON_CLEARED_MESSAGE));
  }
}

function appendScenario4Options(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: DecisionHandlers,
  lookup: HeroSignatureAllyLookup,
): void {
  const data = readScenarioData(run.scenarios[scenarioKey]);

  const prisonGroup = fieldsetGroup('hydra-prison-group', 'Cárcel de Hydra derrotada');
  prisonGroup.append(
    instruction(
      'Marca esta casilla si el plan secundario Cárcel de Hydra no está en juego al ganar. Solo entonces los jugadores en modo Héroe podrán sustituir su mejora básica por la superior.',
    ),
  );
  const prison = checkbox('hydra-prison-defeated', '', data.hydraPrisonDefeated, false);
  prison.setAttribute('aria-label', 'Cárcel de Hydra derrotada');
  prison.addEventListener('change', () => {
    const hadRemovals = data.alliesRemovedFromCampaign.length > 0;
    const result = updateScenarioData(run, scenarioKey, { hydraPrisonDefeated: prison.checked });
    commit(result, handlers);
    if (result.ok && prison.checked && hadRemovals) {
      handlers.notify(PRISON_CLEARED_MESSAGE);
    }
  });
  prisonGroup.append(prison);
  container.append(prisonGroup);

  appendPlayerGroup(container, run, scenarioKey, 'hero-mode', data.playersEndedInHeroMode, handlers);
  appendPlayerGroup(container, run, scenarioKey, 'engaged-enemy', data.playersEngagedWithEnemy, handlers);

  const removedGroup = fieldsetGroup('removed-allies-group', 'Aliados eliminados de la campaña');
  removedGroup.append(
    instruction(
      'Marca los aliados que quedaron bajo la Cárcel de Hydra. No podrán incluirse en ningún mazo durante el resto de la campaña.',
    ),
  );
  const options = signatureAllyRemovalOptions(run, lookup);
  for (const stored of data.alliesRemovedFromCampaign) {
    if (!options.includes(stored)) options.push(stored);
  }
  if (options.length > 0) {
    for (const option of options) {
      const input = checkbox(
        'removed-ally',
        option,
        data.alliesRemovedFromCampaign.includes(option),
        data.hydraPrisonDefeated,
      );
      input.dataset.ally = option;
      input.setAttribute('aria-label', option);
      input.addEventListener('change', () => {
        const next = input.checked
          ? [...data.alliesRemovedFromCampaign, option]
          : data.alliesRemovedFromCampaign.filter((candidate) => candidate !== option);
        commit(updateScenarioData(run, scenarioKey, { alliesRemovedFromCampaign: next }), handlers);
      });
      const label = document.createElement('label');
      label.append(input, document.createTextNode(option));
      removedGroup.append(label);
    }
    container.append(removedGroup);
  }

  appendScenario4Notices(container, run);
}

export function appendScenarioOptions(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: DecisionHandlers,
  lookup: HeroSignatureAllyLookup = getHeroByHeroeId,
): void {
  if (scenarioKey === 'scenario1') {
    appendWeaponOptions(container, run, scenarioKey, handlers);
    return;
  }
  if (scenarioKey === 'scenario2') {
    appendDelayCounterOption(container, run, scenarioKey, handlers);
    return;
  }
  if (scenarioKey === 'scenario3') {
    appendRescuedAllyOptions(container, run, scenarioKey, handlers);
    return;
  }
  if (scenarioKey === 'scenario4') {
    appendScenario4Options(container, run, scenarioKey, handlers, lookup);
  }
}

function appendScenario1Summary(container: HTMLElement, run: CampaignRun): void {
  const data = readScenarioData(run.scenarios.scenario1);
  if (data.experimentalWeaponsAdded.length === 0) return;
  const names = data.experimentalWeaponsAdded
    .map((key) => getCatalogOption(EXPERIMENTAL_WEAPONS, key)?.spanishName ?? key)
    .join(', ');
  container.append(field('experimental-weapons', names));
}

function appendScenario2Summary(container: HTMLElement, run: CampaignRun): void {
  const data = readScenarioData(run.scenarios.scenario2);
  container.append(field('delay-counters', `Contadores de retraso: ${data.delayCountersOnMainScheme}`));
}

function appendScenario3Summary(container: HTMLElement, run: CampaignRun): void {
  const data = readScenarioData(run.scenarios.scenario3);
  const totalAssigned = run.players.reduce((sum, player) => sum + (player.rescuedAlly?.length ?? 0), 0);
  if (data.rescuedAlliesCount === 0 && totalAssigned === 0) return;

  container.append(field('rescued-allies-total', `Total de aliados rescatados: ${data.rescuedAlliesCount}`));
  for (const player of run.players) {
    const held = player.rescuedAlly ?? [];
    if (held.length === 0) continue;
    const names = held
      .map((key) => getCatalogOption(RESCUED_ALLIES, key)?.spanishName ?? key)
      .join(', ');
    container.append(field('rescued-allies-player', `${player.heroeName}: ${names}`));
  }
}

function playerNames(run: CampaignRun, playerNumbers: number[]): string {
  const names = run.players
    .filter((player) => playerNumbers.includes(player.playerNumber))
    .map((player) => player.heroeName);
  return names.length > 0 ? names.join(', ') : 'Ninguno';
}

function appendScenario4Summary(container: HTMLElement, run: CampaignRun): void {
  const data = readScenarioData(run.scenarios.scenario4);
  container.append(
    field('hydra-prison-defeated', `Cárcel de Hydra derrotada: ${data.hydraPrisonDefeated ? 'Sí' : 'No'}`),
  );
  container.append(
    field(
      'players-ended-in-hero-mode',
      `Jugadores que acabaron en modo Héroe: ${playerNames(run, data.playersEndedInHeroMode)}`,
    ),
  );
  container.append(
    field(
      'players-engaged-with-enemy',
      `Jugadores enfrentados a Esbirros: ${playerNames(run, data.playersEngagedWithEnemy)}`,
    ),
  );
  if (data.alliesRemovedFromCampaign.length > 0) {
    container.append(
      field('allies-removed', `Aliados eliminados: ${data.alliesRemovedFromCampaign.join(', ')}`),
    );
  }
  appendScenario4Notices(container, run);
}

export function appendScenarioSummary(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
): void {
  if (scenarioKey === 'scenario1') {
    appendScenario1Summary(container, run);
    return;
  }
  if (scenarioKey === 'scenario2') {
    appendScenario2Summary(container, run);
    return;
  }
  if (scenarioKey === 'scenario3') {
    appendScenario3Summary(container, run);
    return;
  }
  if (scenarioKey === 'scenario4') {
    appendScenario4Summary(container, run);
  }
}

export function appendScenarioControls(
  row: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  readOnly: boolean,
  handlers: DecisionHandlers,
): void {
  void readOnly;
  void handlers;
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
