import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { scenarioFieldset, scenarioInstruction } from '../../campaign-run-detail/ui/scenario-option-groups';
import { GALACTIC_ARTIFACTS, MARKET_CARDS } from '../data/catalogs';
import { campaign002ScenarioName, isCampaign002ScenarioKey } from '../domain/scenarios';
import {
  addArtifact,
  addCollectionCard,
  availableArtifacts,
  isPowerGemEditable,
  powerGemHeroOptions,
  removeArtifact,
  removeCollectionCard,
  setPowerGemControl,
} from '../domain/collection';
import type { Campaign002MutationError, Campaign002MutationResult } from '../domain/mutations';
import {
  isLastSuccessfulCampaign002Scenario,
  reopenCampaign002Scenario,
  revertCampaign002Scenario,
} from '../domain/reversion';
import {
  normalizeCampaign002Run,
  readCardsInCollection,
  readEarnedUnits,
  readEliminatedPlayers,
  readEvasionCounters,
  readGalacticArtifacts,
  readHeadhunterDefeated,
  readPowerGemControl,
  readPurchasedMarketCards,
} from '../domain/run-fields';
import {
  campaign002ResultGuard,
  headhunterDefeatCount,
  headhunterEncounterSet,
  pincerManeuverThreat,
  setEliminatedPlayers,
  setEvasionCounters,
  setHeadhunterDefeated,
} from '../domain/scenario-data';
import {
  availableMarketCards,
  computePlayerUnits,
  marketCardCost,
  purchaseMarketCard,
  removeMarketCard,
  setEarnedUnits,
} from '../domain/units';

/** Step-1 copy: unit formula per scenario (D-196, FR-31). */
const UNIT_INSTRUCTIONS: Readonly<Record<string, string>> = {
  scenario1:
    'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego y 1 si el Plan principal está en la etapa 1B («Invasión extraterrestre»).',
  scenario2:
    'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego, 1 si hay como mucho 1 carta en la Colección y 1 si no hay Amenaza sobre el Plan principal.',
  scenario3:
    'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego y 1 por cada 2 Planes secundarios de Artefactos galácticos en la zona de victoria.',
  scenario4:
    'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego, 1 si hay como mucho 1 contador de Evasión sobre la Nave de Nébula y 1 si el Plan principal está en la etapa 1B («El arte de la evasión»).',
};

export interface Campaign002SectionDeps {
  /** Persists the next run. Returns false when the shared save policy failed. */
  save(next: CampaignRun): Promise<boolean>;
  confirm(message: string): boolean;
  notify(message: string): void;
}

export interface Campaign002Section {
  element: HTMLElement;
  render(run: CampaignRun, readOnly: boolean): void;
  appendPlayerControls(
    panel: HTMLElement,
    run: CampaignRun,
    player: PlayerData,
    readOnly: boolean,
  ): void;
  appendScenarioControls(row: HTMLElement, run: CampaignRun, key: string, readOnly: boolean): void;
  appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void;
  appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void;
  validateScenarioSuccess(run: CampaignRun, key: string): string | undefined;
  dispose(): void;
}

const MESSAGES: Record<Campaign002MutationError, string> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  UNKNOWN_PLAYER: 'No se encontró al jugador.',
  SCENARIO_NOT_CURRENT: 'Ese escenario no está en curso.',
  SCENARIO_NOT_EDITABLE: 'Ese escenario no admite este dato.',
  SCENARIO_UNITS_NOT_EDITABLE:
    'Las unidades no se pueden editar en un escenario pendiente o en el escenario 5.',
  INVALID_UNITS: 'Las unidades deben ser un entero igual o mayor que 0.',
  UNITS_REDUCTION_BLOCKED:
    'No puedes reducir las unidades conseguidas: algún jugador tendría unidades disponibles negativas.',
  UNKNOWN_MARKET_CARD: 'La carta del Mercado no es válida.',
  MARKET_CARD_ALREADY_OWNED: 'Esa carta ya está en el mazo de otro jugador.',
  MARKET_CARD_NOT_OWNED: 'Esa carta no está en el mazo del jugador.',
  INSUFFICIENT_UNITS: 'No tienes unidades suficientes para esa carta.',
  INVALID_EVASION_COUNTERS: 'Los Contadores de Evasión deben ser un entero entre 0 y 3.',
  EVASION_SCENARIO_ONLY: 'Los Contadores de Evasión solo se registran en el escenario 4.',
  ELIMINATED_PLAYERS_EXPERT_ONLY:
    'Los jugadores eliminados solo se registran en dificultad Experto.',
  INVALID_PLAYER_NUMBER: 'El jugador marcado no es válido.',
  ARTIFACT_NOT_ELIGIBLE: 'Ese artefacto no va a la zona de victoria.',
  ARTIFACT_ALREADY_PRESENT: 'Ese artefacto ya está en la zona de victoria.',
  ARTIFACT_NOT_PRESENT: 'Ese artefacto no está en la zona de victoria.',
  INVALID_COLLECTION_ENTRY: 'Escribe el nombre de la carta antes de añadirla.',
  POWER_GEM_NOT_EDITABLE: 'La Gema del Poder solo se controla durante el escenario 4.',
  UNKNOWN_HERO: 'El héroe seleccionado no está en la partida.',
  SCENARIO_NOT_SUCCESSFUL: 'El escenario no se puede revertir.',
  NOT_LAST_SUCCESSFUL: 'Solo se puede reabrir el último escenario superado.',
};

const EMPTY_MARKET_MESSAGE =
  'El Mercado está vacío: todas las cartas del Mercado ya están en los mazos de los jugadores';
const REOPEN_CONFIRMATION =
  '¿Reabrir el escenario? Los escenarios posteriores en curso se reiniciarán.';
const REVERT_CONFIRMATION =
  '¿Revertir el escenario a pendiente? Se borrarán sus datos y los de los escenarios posteriores.';
const EVASION_REQUIRED_MESSAGE =
  'Registra los Contadores de Evasión antes de superar el escenario.';

function action(name: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = name;
  button.textContent = label;
  return button;
}

function field(name: string, text: string): HTMLElement {
  const span = document.createElement('span');
  span.dataset.field = name;
  span.textContent = text;
  return span;
}

function heading(level: 2 | 3, text: string): HTMLElement {
  const element = document.createElement(`h${level}`);
  element.textContent = text;
  return element;
}

function option(value: string, label: string): HTMLOptionElement {
  const element = document.createElement('option');
  element.value = value;
  element.textContent = label;
  return element;
}

export function createCampaign002Section(deps: Campaign002SectionDeps): Campaign002Section {
  const element = document.createElement('section');
  element.dataset.role = 'campaign-002-section';

  let currentRun: CampaignRun | undefined;
  let pending: Promise<void> = Promise.resolve();

  /**
   * Serializes mutations so each one starts from the latest saved run. Without
   * this, two rapid edits on the pre-render DOM can lose the first write.
   */
  function commit(
    operation: (run: CampaignRun) => Campaign002MutationResult,
    draft?: HTMLElement,
  ): void {
    pending = pending
      .then(async () => {
        const run = currentRun;
        if (run === undefined) return;

        const result = operation(run);
        if (!result.ok) {
          deps.notify(MESSAGES[result.error]);
          return;
        }

        const next = normalizeCampaign002Run(result.run);
        let saved = false;
        try {
          saved = await deps.save(next);
        } catch {
          saved = false;
        }
        if (!saved) {
          // The screen replaces itself with the save-error state; drop any queued
          // edits so they cannot persist from the pre-failure run.
          currentRun = undefined;
          return;
        }

        currentRun = next;
        draft?.remove();
      })
      .catch(() => undefined);
  }

  function appendHeadhunterSummary(run: CampaignRun): void {
    const count = headhunterDefeatCount(run);
    const container = document.createElement('div');
    container.dataset.role = 'headhunter-summary';
    container.append(heading(3, 'Cazador de cabeza'));
    container.append(field('headhunter-count', `Cazador de cabeza derrotado: ${count}`));

    const list = document.createElement('ul');
    list.dataset.role = 'headhunter-cards';
    for (const card of headhunterEncounterSet(count)) {
      const item = document.createElement('li');
      item.dataset.role = 'headhunter-card';
      item.dataset.key = card.key;
      item.textContent = card.label;
      list.append(item);
    }
    container.append(list);
    element.append(container);
  }

  function appendArtifacts(run: CampaignRun, readOnly: boolean): void {
    const container = document.createElement('section');
    container.dataset.role = 'artifacts';
    container.append(heading(3, 'Artefactos galácticos en la zona de victoria'));

    const list = document.createElement('ul');
    list.dataset.role = 'artifact-list';
    for (const setNumber of readGalacticArtifacts(run)) {
      const artifact = GALACTIC_ARTIFACTS.find((entry) => entry.setNumber === setNumber);
      const item = document.createElement('li');
      item.dataset.role = 'artifact-row';
      item.dataset.artifact = setNumber;
      item.append(field('artifact-name', artifact?.spanishName ?? setNumber));
      if (!readOnly) {
        const remove = action('remove-artifact', 'Eliminar');
        remove.dataset.artifact = setNumber;
        remove.addEventListener('click', () =>
          commit((current) => removeArtifact(current, setNumber)),
        );
        item.append(remove);
      }
      list.append(item);
    }
    container.append(list);

    const available = availableArtifacts(run);
    const add = action('add-artifact', 'Añadir Artefacto');
    add.disabled = readOnly || available.length === 0;
    add.addEventListener('click', () => {
      const draft = document.createElement('div');
      draft.dataset.role = 'artifact-draft';
      const select = document.createElement('select');
      select.dataset.role = 'artifact-select';
      select.append(option('', 'Selecciona un artefacto'));
      for (const artifact of available) {
        select.append(option(artifact.setNumber, artifact.spanishName));
      }
      select.addEventListener('change', () => {
        if (select.value === '') return;
        const setNumber = select.value;
        commit((current) => addArtifact(current, setNumber), draft);
      });
      const cancel = action('cancel-artifact', 'Cancelar');
      cancel.addEventListener('click', () => draft.remove());
      draft.append(select, cancel);
      container.append(draft);
    });
    container.append(add);
    element.append(container);
  }

  function appendCollection(run: CampaignRun, readOnly: boolean): void {
    const container = document.createElement('section');
    container.dataset.role = 'collection';
    container.append(heading(3, 'Cartas en la Colección'));

    const list = document.createElement('ul');
    list.dataset.role = 'collection-list';
    readCardsInCollection(run).forEach((card, index) => {
      const item = document.createElement('li');
      item.dataset.role = 'collection-row';
      item.dataset.index = String(index);
      item.append(field('collection-card', card));
      if (!readOnly) {
        const remove = action('remove-collection-card', 'Eliminar');
        remove.dataset.index = String(index);
        remove.addEventListener('click', () =>
          commit((current) => removeCollectionCard(current, index)),
        );
        item.append(remove);
      }
      list.append(item);
    });
    container.append(list);

    const add = action('add-collection-card', 'Añadir Carta');
    add.disabled = readOnly;
    add.addEventListener('click', () => {
      const draft = document.createElement('div');
      draft.dataset.role = 'collection-draft';
      const input = document.createElement('input');
      input.type = 'text';
      input.dataset.role = 'collection-input';
      const save = action('save-collection-card', 'Añadir');
      save.addEventListener('click', () => {
        const value = input.value;
        commit((current) => addCollectionCard(current, value), draft);
      });
      const cancel = action('cancel-collection-card', 'Cancelar');
      cancel.addEventListener('click', () => draft.remove());
      draft.append(input, save, cancel);
      container.append(draft);
    });
    container.append(add);
    element.append(container);
  }

  function appendPowerGem(run: CampaignRun, readOnly: boolean): void {
    const label = document.createElement('label');
    label.append('Control de la Gema del Poder');
    const select = document.createElement('select');
    select.dataset.role = 'power-gem-select';
    select.append(option('', 'Sin control'));
    for (const heroeName of powerGemHeroOptions(run)) {
      select.append(option(heroeName, heroeName));
    }
    select.value = readPowerGemControl(run) ?? '';
    select.disabled = readOnly || !isPowerGemEditable(run);
    select.addEventListener('change', () => {
      const heroeName = select.value === '' ? null : select.value;
      commit((current) => setPowerGemControl(current, heroeName));
    });
    label.append(select);
    element.append(label);
  }

  function render(run: CampaignRun, readOnly: boolean): void {
    currentRun = run;
    element.replaceChildren();
    appendHeadhunterSummary(run);
    appendArtifacts(run, readOnly);
    appendCollection(run, readOnly);
    appendPowerGem(run, readOnly);
  }

  function appendPlayerControls(
    panel: HTMLElement,
    run: CampaignRun,
    player: PlayerData,
    readOnly: boolean,
  ): void {
    currentRun = run;
    const units = computePlayerUnits(run).find(
      (entry) => entry.playerNumber === player.playerNumber,
    );

    const unitContainer = document.createElement('div');
    unitContainer.dataset.role = 'player-units';
    unitContainer.dataset.player = String(player.playerNumber);
    unitContainer.append(
      field('total-units-earned', `Unidades totales conseguidas: ${units?.totalUnitsEarned ?? 0}`),
      field('units-spent', `Unidades consumidas: ${units?.unitsSpent ?? 0}`),
      field('available-units', `Unidades disponibles: ${units?.availableUnits ?? 0}`),
    );
    panel.append(unitContainer);

    const marketContainer = document.createElement('div');
    marketContainer.dataset.role = 'market-cards';
    marketContainer.dataset.player = String(player.playerNumber);

    const list = document.createElement('ul');
    list.dataset.role = 'market-card-list';
    for (const card of readPurchasedMarketCards(player)) {
      const item = document.createElement('li');
      item.dataset.role = 'market-card-row';
      item.dataset.card = card.cardId;
      const name = MARKET_CARDS.find((entry) => entry.cardId === card.cardId)?.spanishName;
      item.append(
        field('market-card-name', name ?? card.cardId),
        field('market-card-cost', `Coste: ${marketCardCost(card.cardId) ?? 0} unidades`),
      );
      if (!readOnly) {
        const remove = action('remove-market-card', 'Eliminar');
        remove.dataset.card = card.cardId;
        remove.addEventListener('click', () =>
          commit((current) => removeMarketCard(current, player.playerNumber, card.cardId)),
        );
        item.append(remove);
      }
      list.append(item);
    }
    marketContainer.append(list);

    const available = availableMarketCards(run);
    if (available.length === 0) {
      const empty = document.createElement('p');
      empty.dataset.role = 'market-empty';
      empty.textContent = EMPTY_MARKET_MESSAGE;
      marketContainer.append(empty);
    }

    const add = action('add-market-card', 'Añadir Carta');
    add.disabled = readOnly || available.length === 0;
    add.addEventListener('click', () => {
      const draft = document.createElement('div');
      draft.dataset.role = 'market-card-draft';
      const select = document.createElement('select');
      select.dataset.role = 'market-card-select';
      select.append(option('', 'Selecciona una carta'));
      for (const card of available) {
        select.append(option(card.cardId, `${card.spanishName} (${card.unitCost} unidades)`));
      }
      const cost = field('market-card-draft-cost', '—');
      select.addEventListener('change', () => {
        if (select.value === '') return;
        const cardId = select.value;
        cost.textContent = `Coste: ${marketCardCost(cardId) ?? 0} unidades`;
        commit((current) => purchaseMarketCard(current, player.playerNumber, cardId), draft);
      });
      const cancel = action('cancel-market-card', 'Eliminar');
      cancel.addEventListener('click', () => draft.remove());
      draft.append(select, cost, cancel);
      marketContainer.append(draft);
    });
    marketContainer.append(add);
    panel.append(marketContainer);
  }

  function applyOptionMutation(
    result: Campaign002MutationResult,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (result.ok) {
      handlers.apply(result.run);
      return;
    }
    handlers.notify(MESSAGES[result.error]);
  }

  function appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (!isCampaign002ScenarioKey(key) || key === 'scenario5') return;
    const entry = run.scenarios[key];
    if (entry === undefined) return;
    const editable = run.status === 'IN_PROGRESS' && entry.status === 'CURRENT';
    const scenarioName = campaign002ScenarioName(key) ?? key;

    const unitsGroup = scenarioFieldset('earned-units-group', 'Unidades conseguidas');
    const unitsText = UNIT_INSTRUCTIONS[key];
    if (unitsText !== undefined) unitsGroup.append(scenarioInstruction(unitsText));
    const units = document.createElement('input');
    units.type = 'number';
    units.min = '0';
    units.dataset.role = 'earned-units';
    units.setAttribute(
      'aria-label',
      `Unidades conseguidas en ${scenarioName}`,
    );
    units.value = String(readEarnedUnits(entry));
    units.disabled = !editable;
    units.addEventListener('change', () => {
      applyOptionMutation(setEarnedUnits(run, key, Number(units.value)), handlers);
    });
    unitsGroup.append(units);
    container.append(unitsGroup);

    const headhunterGroup = scenarioFieldset('headhunter-group', 'Cazador de cabezas badoon');
    headhunterGroup.append(
      scenarioInstruction(
        'Marca esta casilla si el «Cazador de cabezas badoon» está en la zona de victoria.',
      ),
    );
    const headhunter = document.createElement('input');
    headhunter.type = 'checkbox';
    headhunter.dataset.role = 'headhunter-defeated';
    headhunter.setAttribute(
      'aria-label',
      `¿Ha sido derrotado el Cazador de cabezas en ${scenarioName}?`,
    );
    headhunter.checked = readHeadhunterDefeated(entry);
    headhunter.disabled = !editable;
    headhunter.addEventListener('change', () => {
      applyOptionMutation(setHeadhunterDefeated(run, key, headhunter.checked), handlers);
    });
    headhunterGroup.append(headhunter);
    container.append(headhunterGroup);

    if (key === 'scenario4') {
      const evasionGroup = scenarioFieldset('evasion-counters-group', 'Contadores de Evasión');
      evasionGroup.append(
        scenarioInstruction(
          'Anota el número de contadores de Evasión que haya sobre la Nave de Nébula.',
        ),
      );
      const evasion = document.createElement('input');
      evasion.type = 'number';
      evasion.min = '0';
      evasion.max = '3';
      evasion.dataset.role = 'evasion-counters';
      evasion.setAttribute(
        'aria-label',
        `Contadores de Evasión de ${scenarioName}`,
      );
      const stored = readEvasionCounters(entry);
      evasion.value = stored === null ? '' : String(stored);
      evasion.disabled = !editable;
      evasion.addEventListener('change', () => {
        applyOptionMutation(setEvasionCounters(run, Number(evasion.value)), handlers);
      });
      evasionGroup.append(evasion);
      container.append(evasionGroup);
    }

    if (run.campaignDifficulty === 'EXPERT') {
      const fieldset = document.createElement('fieldset');
      fieldset.dataset.role = 'eliminated-players';
      const legend = document.createElement('legend');
      legend.textContent = 'Jugadores eliminados';
      fieldset.append(legend);
      fieldset.append(
        scenarioInstruction(
          'Marca los jugadores derrotados durante el escenario; en Experto no participan en las instrucciones de victoria.',
        ),
      );
      const eliminated = readEliminatedPlayers(entry, run.playerCount);
      for (const player of run.players) {
        const label = document.createElement('label');
        label.append(player.heroeName);
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.role = 'eliminated-player';
        checkbox.dataset.player = String(player.playerNumber);
        checkbox.checked = eliminated.includes(player.playerNumber);
        checkbox.disabled = !editable;
        checkbox.addEventListener('change', () => {
          const selected = [...fieldset.querySelectorAll<HTMLInputElement>(
            '[data-role="eliminated-player"]',
          )]
            .filter((input) => input.checked)
            .map((input) => Number(input.dataset.player));
          applyOptionMutation(setEliminatedPlayers(run, key, selected), handlers);
        });
        label.append(checkbox);
        fieldset.append(label);
      }
      container.append(fieldset);
    }
  }

  function appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void {
    if (!isCampaign002ScenarioKey(key) || key === 'scenario5') return;
    const entry = run.scenarios[key];
    if (entry === undefined) return;

    container.append(
      field('earned-units-summary', `Unidades conseguidas: ${readEarnedUnits(entry)}`),
    );
    container.append(
      field(
        'headhunter-summary',
        `Cazador de cabezas derrotado: ${readHeadhunterDefeated(entry) ? 'Sí' : 'No'}`,
      ),
    );
    if (key === 'scenario4') {
      const counters = readEvasionCounters(entry);
      container.append(
        field('evasion-summary', `Contadores de Evasión: ${counters === null ? '—' : counters}`),
      );
    }
    if (run.campaignDifficulty === 'EXPERT') {
      const eliminated = readEliminatedPlayers(entry, run.playerCount);
      const names = run.players
        .filter((player) => eliminated.includes(player.playerNumber))
        .map((player) => player.heroeName);
      container.append(
        field(
          'eliminated-players-summary',
          `Jugadores eliminados: ${names.length === 0 ? 'Ninguno' : names.join(', ')}`,
        ),
      );
    }
  }

  function validateScenarioSuccess(run: CampaignRun, key: string): string | undefined {
    return campaign002ResultGuard(run, key, 'SUCCESSFUL') !== undefined
      ? EVASION_REQUIRED_MESSAGE
      : undefined;
  }

  function appendScenarioControls(
    row: HTMLElement,
    run: CampaignRun,
    key: string,
    readOnly: boolean,
  ): void {
    currentRun = run;
    const entry = run.scenarios[key];
    if (entry === undefined) return;

    const container = document.createElement('div');
    container.dataset.role = 'campaign-002-scenario-controls';
    container.dataset.scenario = key;

    if (key === 'scenario5') {
      const threat = pincerManeuverThreat(run);
      const summary = document.createElement('div');
      summary.dataset.role = 'pincer-threat';
      summary.textContent = `Amenaza en Pincer Maneuver: ${threat === null ? '—' : threat}`;
      container.append(summary);
    }

    if (!readOnly && entry.status === 'SUCCESSFUL') {
      if (isLastSuccessfulCampaign002Scenario(run, key)) {
        const reopen = action('reopen-scenario', 'Reabrir escenario');
        reopen.dataset.scenario = key;
        reopen.addEventListener('click', () => {
          if (!deps.confirm(REOPEN_CONFIRMATION)) return;
          commit((current) => reopenCampaign002Scenario(current, key));
        });
        container.append(reopen);
      }
      const revert = action('revert-scenario', 'Revertir a pendiente');
      revert.dataset.scenario = key;
      revert.addEventListener('click', () => {
        if (!deps.confirm(REVERT_CONFIRMATION)) return;
        commit((current) => revertCampaign002Scenario(current, key));
      });
      container.append(revert);
    }

    row.append(container);
  }

  return {
    element,
    render,
    appendPlayerControls,
    appendScenarioControls,
    appendScenarioOptions,
    appendScenarioSummary,
    validateScenarioSuccess,
    dispose() {
      currentRun = undefined;
      element.replaceChildren();
    },
  };
}

