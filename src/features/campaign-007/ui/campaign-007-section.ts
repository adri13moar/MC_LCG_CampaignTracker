import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { OVERSEERS } from '../data/catalogs';
import type { OverseerKey } from '../data/catalogs';
import {
  setMissionAssignment,
  setMissionDefeated,
  setMissionNotDefeated,
} from '../domain/missions';
import { isLastSuccessful007Scenario, revertCampaign007Scenario } from '../domain/reversion';
import { missionEditable, readOverseers, readSideMissions } from '../domain/run-fields';

export interface Campaign007SectionDeps {
  save(next: CampaignRun): Promise<boolean>;
  notify(message: string): void;
  confirm?(message: string): boolean;
}

export interface Campaign007Section {
  element: HTMLElement;
  render(run: CampaignRun, readOnly: boolean): void;
  appendScenarioControls(row: HTMLElement, run: CampaignRun, key: string, readOnly: boolean): void;
  dispose(): void;
}

type SectionResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

const DEFAULT_ERROR = 'No se pudo aplicar el cambio de campaña.';

const MESSAGES: Record<string, string> = {
  MISSION_LOCKED: 'Esa misión no se puede editar en este momento.',
  SCENARIO_TAKEN: 'Ese escenario ya tiene una misión asignada.',
  PROFESSOR_FIXED: 'Proteger al Profesor siempre pertenece al escenario 5.',
  NO_MISSION_AVAILABLE: 'No quedan misiones disponibles para asignar.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  SCENARIO_NOT_RESOLVED: 'El escenario no se puede revertir.',
  NOT_LAST_SUCCESSFUL: 'Solo se puede reabrir el último escenario superado.',
};

const REOPEN_CONFIRMATION =
  '¿Reabrir el escenario? Los escenarios posteriores en curso se reiniciarán.';
const REVERT_CONFIRMATION =
  '¿Revertir el escenario a pendiente? Se borrarán sus datos y los de los escenarios posteriores.';

function action(name: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = name;
  button.textContent = label;
  return button;
}

function heading(text: string): HTMLElement {
  const element = document.createElement('h2');
  element.textContent = text;
  return element;
}

function subheading(text: string): HTMLElement {
  const element = document.createElement('h3');
  element.textContent = text;
  return element;
}

function withOverseer(run: CampaignRun, key: OverseerKey, value: boolean): CampaignRun {
  const next = structuredClone(run);
  next.overseers = { ...readOverseers(run), [key]: value };
  return next;
}

export function createCampaign007Section(deps: Campaign007SectionDeps): Campaign007Section {
  const element = document.createElement('section');
  element.dataset.role = 'campaign-007-section';

  let currentRun: CampaignRun | undefined;
  let pending: Promise<void> = Promise.resolve();

  function commit(operation: (run: CampaignRun) => SectionResult): void {
    pending = pending
      .then(async () => {
        const run = currentRun;
        if (run === undefined) return;
        const result = operation(run);
        if (!result.ok) {
          deps.notify(MESSAGES[result.error] ?? DEFAULT_ERROR);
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
      })
      .catch(() => undefined);
  }

  function appendCheckbox(
    row: HTMLElement,
    role: string,
    labelText: string,
    checked: boolean,
    disabled: boolean,
    onChange: (checked: boolean) => void,
    accessibleName: string,
  ): void {
    const cell = document.createElement('td');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.role = role;
    input.setAttribute('aria-label', accessibleName);
    input.checked = checked;
    input.disabled = disabled;
    input.addEventListener('change', () => {
      onChange(input.checked);
    });
    label.append(labelText, input);
    cell.append(label);
    row.append(cell);
  }

  function renderMissions(run: CampaignRun, readOnly: boolean): void {
    element.append(heading('Misiones secundarias'));

    const table = document.createElement('table');
    table.dataset.role = 'mission-table';
    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const label of ['Misión', 'Escenario asignado', 'Derrotada', 'No derrotada']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headRow.append(cell);
    }
    head.append(headRow);
    table.append(head);

    const body = document.createElement('tbody');
    for (const mission of readSideMissions(run)) {
      const row = document.createElement('tr');
      row.dataset.role = 'mission-row';
      row.dataset.mission = mission.missionKey;

      const name = document.createElement('th');
      name.scope = 'row';
      name.dataset.field = 'mission-name';
      name.textContent = mission.missionNameEs;
      row.append(name);

      const editable =
        !readOnly && run.status === 'IN_PROGRESS' && missionEditable(run, mission);

      const assignmentCell = document.createElement('td');
      const select = document.createElement('select');
      select.dataset.role = 'mission-assignment';
      select.setAttribute('aria-label', `Escenario asignado a ${mission.missionNameEs}`);
      if (mission.assignedScenario === null) {
        select.append(new Option('Sin asignar', ''));
      }
      for (let scenarioNumber = 1; scenarioNumber <= 5; scenarioNumber += 1) {
        select.append(new Option(`Escenario ${scenarioNumber}`, String(scenarioNumber)));
      }
      select.value = mission.assignedScenario === null ? '' : String(mission.assignedScenario);
      select.disabled = !editable;
      select.addEventListener('change', () => {
        const scenarioNumber = Number(select.value);
        const reset = () => {
          select.value = mission.assignedScenario === null ? '' : String(mission.assignedScenario);
        };
        if (!Number.isInteger(scenarioNumber) || scenarioNumber < 1 || scenarioNumber > 5) {
          reset();
          return;
        }
        if (currentRun !== undefined) {
          const preview = setMissionAssignment(currentRun, mission.missionKey, scenarioNumber);
          if (!preview.ok) {
            deps.notify(MESSAGES[preview.error] ?? DEFAULT_ERROR);
            reset();
            return;
          }
        }
        commit((current) => setMissionAssignment(current, mission.missionKey, scenarioNumber));
      });
      assignmentCell.append(select);
      row.append(assignmentCell);

      appendCheckbox(row, 'mission-defeated', 'Derrotada', mission.isDefeated, !editable, (checked) => {
        commit((current) => setMissionDefeated(current, mission.missionKey, checked));
      }, `Derrotada en ${mission.missionNameEs}`);
      appendCheckbox(
        row,
        'mission-not-defeated',
        'No derrotada',
        mission.isNotDefeated,
        !editable,
        (checked) => {
          commit((current) => setMissionNotDefeated(current, mission.missionKey, checked));
        },
        `No derrotada en ${mission.missionNameEs}`,
      );

      body.append(row);
    }
    table.append(body);
    const scroll = document.createElement('div');
    scroll.dataset.role = 'mission-table-scroll';
    scroll.append(table);
    element.append(scroll);
  }

  function renderOverseers(run: CampaignRun, readOnly: boolean): void {
    element.append(subheading('Overseers derrotados'));

    const group = document.createElement('fieldset');
    group.dataset.role = 'overseers';
    const legend = document.createElement('legend');
    legend.textContent = 'Overseers derrotados';
    group.append(legend);

    const overseers = readOverseers(run);
    for (const definition of OVERSEERS) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.role = 'overseer';
      input.dataset.overseer = definition.overseerKey;
      input.setAttribute('aria-label', definition.spanishName);
      input.checked = overseers[definition.overseerKey];
      input.disabled = readOnly || run.status !== 'IN_PROGRESS';
      input.addEventListener('change', () => {
        const checked = input.checked;
        commit((current) => ({
          ok: true,
          run: withOverseer(current, definition.overseerKey, checked),
        }));
      });
      label.append(input, definition.spanishName);
      group.append(label);
    }

    element.append(group);
  }

  function render(run: CampaignRun, readOnly: boolean): void {
    currentRun = run;
    element.replaceChildren();
    renderMissions(run, readOnly);
    renderOverseers(run, readOnly);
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
    if (readOnly || run.status !== 'IN_PROGRESS' || entry.status !== 'SUCCESSFUL') return;

    const container = document.createElement('div');
    container.dataset.role = 'campaign-007-scenario-controls';
    container.dataset.scenario = key;

    if (isLastSuccessful007Scenario(run, key)) {
      const reopen = action('reopen-scenario', 'Reabrir escenario');
      reopen.dataset.scenario = key;
      reopen.addEventListener('click', () => {
        if (!(deps.confirm?.(REOPEN_CONFIRMATION) ?? true)) return;
        commit((current) => revertCampaign007Scenario(current, key, 'CURRENT'));
      });
      container.append(reopen);
    }

    const revert = action('revert-scenario', 'Revertir a pendiente');
    revert.dataset.scenario = key;
    revert.addEventListener('click', () => {
      if (!(deps.confirm?.(REVERT_CONFIRMATION) ?? true)) return;
      commit((current) => revertCampaign007Scenario(current, key, 'PENDING'));
    });
    container.append(revert);

    row.append(container);
  }

  return {
    element,
    render,
    appendScenarioControls,
    dispose() {
      currentRun = undefined;
      element.replaceChildren();
    },
  };
}
