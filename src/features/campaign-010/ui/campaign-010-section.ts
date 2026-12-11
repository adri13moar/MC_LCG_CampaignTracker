import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_010_SCENARIOS, VILLAINS, villainSpanishName } from '../domain/catalogs';
import type { Villain } from '../domain/catalogs';
import {
  addRemovedCard,
  expertFailureMessage,
  maryAllyMessage,
  removeRemovedCard,
  setMaryDefeated,
  setTrustEstablished,
} from '../domain/extras';
import { setKingpinDefeated } from '../domain/kingpin';
import {
  assignVillain,
  randomizeVillain,
  randomizerAvailable,
  runScenarioRandomizer,
  setAttemptState,
  setCompleted,
  suggestedOrder,
} from '../domain/state';
import {
  freeVillains,
  kingpinUnlocked,
  readKingpinDefeated,
  readMaryDefeated,
  readRemovedCards,
  readScenario,
  readTrustEstablished,
  readVillainMode,
} from '../domain/run-fields';
import type { RemovedCardType, ScenarioAttemptState } from '../domain/run-fields';

export interface Campaign010SectionDeps {
  save(next: CampaignRun): Promise<boolean>;
  notify(message: string): void;
  today: string;
  random?: () => number;
}

export interface Campaign010Section {
  element: HTMLElement;
  render(run: CampaignRun, readOnly: boolean): void;
  dispose(): void;
}

type SectionResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  UNKNOWN_VILLAIN: 'El villano no es válido.',
  VILLAIN_TAKEN: 'Ese villano ya está asignado a otro escenario.',
  VILLAIN_FROZEN: 'El villano no se puede cambiar después del primer intento.',
  NO_VILLAIN: 'Asigna un villano antes de completar el escenario.',
  SCENARIO_COMPLETED: 'El escenario ya está completado.',
  COMPLETED_BLOCKED: 'Un escenario fracasado no se puede completar.',
  NO_AVAILABLE_SCENARIOS: 'No quedan escenarios disponibles.',
  KINGPIN_LOCKED: 'Completa o fracasa los cinco escenarios antes de enfrentarte a Kingpin.',
  INVALID_CARD: 'El nombre de la carta no es válido.',
  DUPLICATE_CARD: 'Esa carta ya está en la lista.',
  INVALID_INDEX: 'La carta no existe.',
};

const ATTEMPT_OPTIONS: ReadonlyArray<{ value: ScenarioAttemptState; label: string }> = [
  { value: 'ATTEMPT_1', label: '1' },
  { value: 'ATTEMPT_2', label: '2' },
  { value: 'FAILED', label: 'Fracasado' },
];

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

export function createCampaign010Section(deps: Campaign010SectionDeps): Campaign010Section {
  const element = document.createElement('section');
  element.dataset.role = 'campaign-010-section';

  let currentRun: CampaignRun | undefined;
  let pending: Promise<void> = Promise.resolve();

  function commit(
    operation: (run: CampaignRun) => SectionResult,
    onSaved?: (run: CampaignRun) => void,
  ): void {
    pending = pending
      .then(async () => {
        const run = currentRun;
        if (run === undefined) return;
        const result = operation(run);
        if (!result.ok) {
          deps.notify(MESSAGES[result.error] ?? 'No se pudo aplicar el cambio de campaña.');
          return;
        }
        let saved = false;
        try {
          saved = await deps.save(result.run);
        } catch {
          saved = false;
        }
        if (!saved) {
          currentRun = undefined;
          return;
        }
        currentRun = result.run;
        onSaved?.(result.run);
      })
      .catch(() => undefined);
  }

  function appendScenarioRow(run: CampaignRun, key: string, readOnly: boolean): HTMLElement {
    const definition = CAMPAIGN_010_SCENARIOS.find((scenario) => scenario.key === key);
    const name = definition?.name ?? key;
    const state = readScenario(run, key);
    const terminal = readOnly || run.status !== 'IN_PROGRESS';
    const frozen = state.attemptState !== 'NONE';

    const row = document.createElement('div');
    row.dataset.role = 'campaign-010-scenario';
    row.dataset.scenario = key;
    row.dataset.completed = String(state.isCompleted);
    row.dataset.failed = String(state.attemptState === 'FAILED');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-labelledby', `campaign-010-scenario-name-${key}`);

    const edition = field(
      'scenario-edition',
      `Edición de escenario · Nº ${definition?.scenarioId ?? key}`,
    );
    const nameField = field('scenario-name', name);
    nameField.id = `campaign-010-scenario-name-${key}`;
    row.append(edition, nameField);

    const villainLabel = document.createElement('label');
    villainLabel.textContent = 'Villano';
    villainLabel.htmlFor = `campaign-010-villain-${key}`;
    const villainSelect = document.createElement('select');
    villainSelect.id = `campaign-010-villain-${key}`;
    villainSelect.dataset.role = 'villain-select';
    villainSelect.dataset.scenario = key;
    villainSelect.setAttribute('aria-label', `Villano de ${name}`);
    if (state.assignedVillain === null) villainSelect.append(new Option('Sin villano', ''));
    const options = new Set<Villain>(freeVillains(run));
    if (state.assignedVillain !== null) options.add(state.assignedVillain);
    for (const definitionVillain of VILLAINS) {
      if (!options.has(definitionVillain.villain)) continue;
      villainSelect.append(new Option(definitionVillain.spanishName, definitionVillain.villain));
    }
    villainSelect.value = state.assignedVillain ?? '';
    villainSelect.disabled = terminal || frozen || state.isCompleted;
    villainSelect.addEventListener('change', () => {
      if (villainSelect.value === '') return;
      const villain = villainSelect.value as Villain;
      commit((current) => assignVillain(current, key, villain));
    });
    row.append(villainLabel, villainSelect);

    const suggestion = suggestedOrder(run);
    if (readVillainMode(run) === 'ORDER' && suggestion !== undefined && state.assignedVillain === null) {
      row.append(field('villain-suggestion', `Sugerencia: ${villainSpanishName(suggestion) ?? suggestion}`));
    }

    const attempt = document.createElement('fieldset');
    attempt.dataset.role = 'attempt-state';
    attempt.dataset.scenario = key;
    attempt.setAttribute('aria-label', `Intentos de ${name}`);
    const attemptLegend = document.createElement('legend');
    attemptLegend.textContent = 'Intentos';
    attempt.append(attemptLegend);
    for (const option of ATTEMPT_OPTIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.attempt = option.value;
      button.textContent = option.label;
      const attemptName = option.value === 'FAILED' ? 'Intento fracasado' : `Intento ${option.label}`;
      button.setAttribute('aria-label', `${attemptName} de ${name}`);
      button.setAttribute('aria-pressed', String(state.attemptState === option.value));
      button.disabled = terminal || state.isCompleted;
      button.addEventListener('click', () => {
        commit(
          (current) => {
            const currentAttempt = readScenario(current, key).attemptState;
            const value: ScenarioAttemptState =
              currentAttempt === option.value ? 'NONE' : option.value;
            return setAttemptState(current, key, value);
          },
          (saved) => {
            if (readScenario(saved, key).attemptState !== 'FAILED') return;
            const message = expertFailureMessage(saved, key);
            if (message !== undefined) deps.notify(message);
          },
        );
      });
      attempt.append(button);
    }
    row.append(attempt);

    const completed = document.createElement('input');
    completed.type = 'checkbox';
    completed.dataset.role = 'scenario-completed';
    completed.dataset.scenario = key;
    completed.checked = state.isCompleted;
    completed.setAttribute('aria-label', `Completado de ${name}`);
    completed.disabled =
      terminal ||
      state.assignedVillain === null ||
      state.attemptState === 'FAILED' ||
      (state.isCompleted && readOnly);
    completed.addEventListener('change', () => {
      const value = completed.checked;
      commit((current) => setCompleted(current, key, value));
    });
    const completedLabel = document.createElement('label');
    completedLabel.append('Completado', completed);
    row.append(completedLabel);

    const draw = action('draw-villain', 'Sortear Villano');
    draw.dataset.scenario = key;
    draw.setAttribute('aria-label', `Sortear villano para ${name}`);
    draw.disabled =
      terminal || frozen || state.isCompleted || state.assignedVillain !== null || freeVillains(run).length === 0;
    draw.addEventListener('click', () => {
      commit((current) => randomizeVillain(current, key, deps.random));
    });
    row.append(draw);

    return row;
  }

  function render(run: CampaignRun, readOnly: boolean): void {
    currentRun = run;
    element.replaceChildren();
    element.append(heading(2, 'Escenarios y villanos'));
    element.append(
      field(
        'villain-mode',
        `Modo de villano: ${readVillainMode(run) === 'RANDOM' ? 'Aleatorio' : 'Orden reglamento'}`,
      ),
    );

    const randomizer = action('scenario-randomizer', 'Generar Escenarios');
    const availableScenarios = randomizerAvailable(run);
    randomizer.disabled =
      readOnly || run.status !== 'IN_PROGRESS' || availableScenarios.length === 0;
    randomizer.addEventListener('click', () => {
      commit((current) => runScenarioRandomizer(current, deps.random));
    });
    element.append(randomizer);
    if (availableScenarios.length === 0) {
      element.append(field('randomizer-empty', 'No quedan escenarios'));
    }

    const scenarioGrid = document.createElement('div');
    scenarioGrid.dataset.role = 'scenario-grid';
    for (const scenario of CAMPAIGN_010_SCENARIOS) {
      scenarioGrid.append(appendScenarioRow(run, scenario.key, readOnly));
    }
    element.append(scenarioGrid);

    const villainList = document.createElement('section');
    villainList.dataset.role = 'villain-list';
    villainList.append(heading(3, 'Lista de Villanos'));
    const assignments = new Map<Villain, string>();
    for (const scenario of CAMPAIGN_010_SCENARIOS) {
      const state = readScenario(run, scenario.key);
      if (state.assignedVillain !== null) assignments.set(state.assignedVillain, scenario.name);
    }
    for (const villain of VILLAINS) {
      const assignedScenario = assignments.get(villain.villain);
      const entry = document.createElement('div');
      entry.dataset.role = 'villain-list-entry';
      entry.dataset.villain = villain.villain;
      entry.dataset.assigned = String(assignedScenario !== undefined);
      entry.append(field('villain-name', villain.spanishName));
      entry.append(
        field(
          'villain-state',
          assignedScenario === undefined ? 'Libre' : `Asignado · ${assignedScenario}`,
        ),
      );
      entry.setAttribute(
        'aria-label',
        assignedScenario === undefined
          ? `${villain.spanishName}, libre`
          : `${villain.spanishName}, asignado a ${assignedScenario}`,
      );
      villainList.append(entry);
    }
    element.append(villainList);

    const kingpin = document.createElement('fieldset');
    kingpin.dataset.role = 'kingpin';
    const legend = document.createElement('legend');
    legend.textContent = 'Escenario final: Kingpin';
    kingpin.append(legend);
    const defeated = document.createElement('input');
    defeated.type = 'checkbox';
    defeated.dataset.role = 'kingpin-defeated';
    defeated.checked = readKingpinDefeated(run);
    defeated.disabled = readOnly || run.status !== 'IN_PROGRESS' || !kingpinUnlocked(run);
    defeated.addEventListener('change', () => {
      const value = defeated.checked;
      commit((current) => setKingpinDefeated(current, value, deps.today));
    });
    const victoryLabel = document.createElement('label');
    victoryLabel.append(defeated, 'Victoria');
    kingpin.append(victoryLabel);
    if (!kingpinUnlocked(run)) {
      kingpin.append(field('kingpin-locked', 'Completa o fracasa los cinco escenarios para desbloquear a Kingpin.'));
    }
    element.append(kingpin);

    element.append(heading(3, 'Resultado de María'));
    for (const [role, label, value, setter] of [
      ['trust', '¿Confianza establecida?', readTrustEstablished(run), setTrustEstablished],
      ['mary', '¿María derrotada?', readMaryDefeated(run), setMaryDefeated],
    ] as const) {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.role = `mary-${role}`;
      input.checked = value;
      input.disabled = readOnly || run.status !== 'IN_PROGRESS';
      input.addEventListener('change', () => {
        const checked = input.checked;
        commit((current) => setter(current, checked));
      });
      const fieldLabel = document.createElement('label');
      fieldLabel.append(input, label);
      element.append(fieldLabel);
    }
    const allyMessage = maryAllyMessage(run);
    if (allyMessage !== undefined) element.append(field('mary-ally', allyMessage));

    element.append(heading(3, 'Aliados y Apoyos eliminados de la campaña'));
    const list = document.createElement('ul');
    list.dataset.role = 'removed-cards';
    readRemovedCards(run).forEach((card, index) => {
      const item = document.createElement('li');
      item.dataset.role = 'removed-card';
      const cardLabel = field(
        'removed-card-label',
        `${card.type === 'ALLY' ? 'Aliado' : 'Apoyo'}: ${card.name}`,
      );
      item.append(cardLabel);
      if (!readOnly && run.status === 'IN_PROGRESS') {
        const remove = action('remove-card', 'Eliminar');
        remove.dataset.index = String(index);
        remove.setAttribute('aria-label', `Eliminar ${card.name}`);
        remove.addEventListener('click', () => {
          commit((current) => removeRemovedCard(current, index));
        });
        item.append(remove);
      }
      list.append(item);
    });
    element.append(list);

    if (!readOnly && run.status === 'IN_PROGRESS') {
      const type = document.createElement('select');
      type.id = 'campaign-010-removed-card-type';
      type.dataset.role = 'removed-card-type';
      type.append(new Option('Aliado', 'ALLY'));
      type.append(new Option('Apoyo', 'SUPPORT'));
      const typeLabel = document.createElement('label');
      typeLabel.textContent = 'Tipo';
      typeLabel.htmlFor = type.id;
      const name = document.createElement('input');
      name.id = 'campaign-010-removed-card-name';
      name.type = 'text';
      name.maxLength = 100;
      name.dataset.role = 'removed-card-name';
      const nameLabel = document.createElement('label');
      nameLabel.textContent = 'Nombre';
      nameLabel.htmlFor = name.id;
      const add = action('add-card', 'Añadir carta');
      add.addEventListener('click', () => {
        const value = name.value;
        const selectedType = type.value as RemovedCardType;
        commit((current) => addRemovedCard(current, selectedType, value));
      });
      element.append(typeLabel, type, nameLabel, name, add);
    }
  }

  return {
    element,
    render,
    dispose() {
      currentRun = undefined;
      element.replaceChildren();
    },
  };
}
