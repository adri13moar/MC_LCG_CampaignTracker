import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { scenarioFieldset, scenarioInstruction } from '../../campaign-run-detail/ui/scenario-option-groups';
import {
  CAMPAIGN_008_SCENARIO_KEYS,
  THUNDERBOLTS,
  evidenceById,
  thunderboltSpanishName,
} from '../domain/catalogs';
import { deriveDeduction, revealedMole } from '../domain/mole';
import { addScenario5Evidence, availableEvidence, revealEvidence } from '../domain/evidence';
import {
  SECRET_DIRECTORS,
  secretMaximum,
  setSecret,
} from '../domain/secrets';
import {
  scenarioSuccessBlocked,
  setAdaptoidUpgrade,
  setGuessedMole,
  setNeededExtraAttempts,
  setRescuedCaptives,
  setSurvivingThunderbolts,
  setTotalThreat,
} from '../domain/scenario-fields';
import {
  isLastSuccessful008Scenario,
  reopenCampaign008Scenario,
  revertCampaign008Scenario,
} from '../domain/reversion';
import {
  readAdaptoidUpgrades,
  readAssignedEvidence,
  readGuessedMole,
  readNeededExtraAttempts,
  readMoleRevealed,
  readRevealedEvidence,
  readRemainingSecrets,
  readRescuedCaptives,
  readSurvivingThunderbolts,
  readTotalThreat,
} from '../domain/run-fields';

export interface Campaign008SectionDeps {
  save(next: CampaignRun): Promise<boolean>;
  notify(message: string): void;
  confirm(message: string): boolean;
  random?: () => number;
}

export interface Campaign008Section {
  element: HTMLElement;
  render(run: CampaignRun, readOnly: boolean): void;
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

type SectionResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  SCENARIO_NOT_EDITABLE: 'Ese dato no se puede editar en este momento.',
  INVALID_VALUE: 'El valor no es válido.',
  UNKNOWN_THUNDERBOLT: 'El Thunderbolt no es válido.',
  SLOT_ALREADY_FILLED: 'Ese hueco de evidencia ya está revelado.',
  POOL_EMPTY: 'No quedan cartas de evidencia disponibles.',
  SCENARIO_FIVE_LOCKED: 'La evidencia del escenario 5 no está disponible.',
  SCENARIO_FIVE_LIMIT: 'Ya se han añadido dos cartas al escenario 5.',
  SCENARIO_NOT_SUCCESSFUL: 'El escenario no se puede revertir.',
  NOT_LAST_SUCCESSFUL: 'Solo se puede reabrir el último escenario superado.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
};

const OPTION_FALLBACK_ERROR = 'No se pudo aplicar el cambio de campaña.';

const REOPEN_CONFIRMATION =
  '¿Reabrir el escenario? Los escenarios posteriores en curso se reiniciarán.';
const REVERT_CONFIRMATION =
  '¿Revertir el escenario a pendiente? Se borrarán sus datos y los de los escenarios posteriores.';
const GUESS_CONFIRMATION =
  'Ha marcado que acertó el topo, pero aún hay más de una sospecha posible. ¿Confirma que acertó?';

const ADAPTOID_UPGRADE_LABELS: Record<
  keyof ReturnType<typeof readAdaptoidUpgrades>,
  string
> = {
  flightUpgrade: 'Mejora de vuelo',
  sarahGarzaUpgrade: 'Mejora de Sarah Garza',
  psionicUpgrade: 'Mejora de psiónica',
  strengthUpgrade: 'Mejora de fuerza',
};

const SECRET_LABELS: Record<(typeof SECRET_DIRECTORS)[number], string> = {
  medicalDirector: 'Director médico',
  surveillanceDirector: 'Director de vigilancia',
  operationsDirector: 'Directora de operaciones',
};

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

function labelWith(labelText: string, control: HTMLElement): HTMLLabelElement {
  const label = document.createElement('label');
  label.append(labelText, control);
  return label;
}

function evidenceLabel(id: string): string {
  return evidenceById(id)?.nameEs ?? id;
}

function applyOptionResult(
  result: SectionResult,
  handlers: ScenarioOptionsHandlers,
): void {
  if (result.ok) {
    handlers.apply(result.run);
    return;
  }
  handlers.notify(MESSAGES[result.error] ?? OPTION_FALLBACK_ERROR);
}

export function createCampaign008Section(deps: Campaign008SectionDeps): Campaign008Section {
  const element = document.createElement('section');
  element.dataset.role = 'campaign-008-section';

  let currentRun: CampaignRun | undefined;
  let pending: Promise<void> = Promise.resolve();

  function commit(operation: (run: CampaignRun) => SectionResult): void {
    pending = pending
      .then(async () => {
        const run = currentRun;
        if (run === undefined) return;
        const result = operation(run);
        if (!result.ok) {
          deps.notify(MESSAGES[result.error] ?? OPTION_FALLBACK_ERROR);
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

  function renderEvidence(run: CampaignRun, readOnly: boolean): void {
    const visible = ['scenario1', 'scenario2', 'scenario3', 'scenario4'].some((key) => {
      const status = run.scenarios[key]?.status;
      return status === 'CURRENT' || status === 'SUCCESSFUL';
    });
    if (!visible) return;

    element.append(heading(3, 'Evidencias acumuladas'));
    for (let scenarioNumber = 1; scenarioNumber <= 4; scenarioNumber += 1) {
      const key = `scenario${scenarioNumber}`;
      const status = run.scenarios[key]?.status;
      if (status !== 'CURRENT' && status !== 'SUCCESSFUL') continue;

      const row = document.createElement('div');
      row.dataset.role = 'evidence-row';
      row.dataset.scenario = String(scenarioNumber);
      row.append(labelWith(`Escenario ${scenarioNumber}`, document.createElement('span')));
      const cardId = readRevealedEvidence(run, scenarioNumber);
      if (cardId !== null) {
        row.append(field('evidence-card', evidenceById(cardId)?.nameEs ?? cardId));
      } else {
        const reveal = action('reveal-evidence', 'Revelar');
        reveal.dataset.scenario = String(scenarioNumber);
        reveal.disabled = readOnly || run.status !== 'IN_PROGRESS';
        reveal.addEventListener('click', () => {
          commit((current) => revealEvidence(current, scenarioNumber, deps.random));
        });
        row.append(reveal);
      }
      element.append(row);
    }
  }

  function renderSecrets(run: CampaignRun, readOnly: boolean): void {
    element.append(heading(3, 'Secretos restantes por escenario'));
    const table = document.createElement('table');
    table.dataset.role = 'secrets-matrix';
    const head = document.createElement('tr');
    head.append(document.createElement('th'));
    for (let scenarioNumber = 1; scenarioNumber <= 4; scenarioNumber += 1) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = `Escenario #${scenarioNumber}`;
      head.append(th);
    }
    table.append(head);

    for (const director of SECRET_DIRECTORS) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = SECRET_LABELS[director];
      tr.append(th);
      for (let scenarioNumber = 1; scenarioNumber <= 4; scenarioNumber += 1) {
        const td = document.createElement('td');
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.max = String(secretMaximum(run));
        input.dataset.role = 'secret';
        input.dataset.director = director;
        input.dataset.scenario = String(scenarioNumber);
        input.setAttribute(
          'aria-label',
          `${SECRET_LABELS[director]}, escenario ${scenarioNumber}`,
        );
        input.value = String(readRemainingSecrets(run, scenarioNumber)[director]);
        const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
        const editable = status === 'CURRENT' || status === 'SUCCESSFUL';
        input.disabled = readOnly || run.status !== 'IN_PROGRESS' || !editable;
        input.addEventListener('change', () => {
          const value = Number(input.value);
          commit((current) => {
            const next = setSecret(current, scenarioNumber, director, value);
            return next === current ? { ok: false, error: 'SCENARIO_NOT_EDITABLE' } : { ok: true, run: next };
          });
        });
        td.append(input);
        tr.append(td);
      }
      table.append(tr);
    }
    element.append(table);
  }

  function renderGrids(run: CampaignRun): void {
    const state = deriveDeduction(run);
    element.append(heading(3, 'Parrillas de deducción'));
    for (const grid of state.grids) {
      const fieldset = document.createElement('fieldset');
      fieldset.dataset.role = 'deduction-grid';
      fieldset.dataset.grid = grid.key;
      const legend = document.createElement('legend');
      legend.textContent = grid.nameEs;
      fieldset.append(legend);
      for (const entry of grid.rows) {
        const row = document.createElement('div');
        row.dataset.role = 'deduction-row';
        row.dataset.row = entry.row.id;
        row.dataset.eliminated = String(entry.eliminated);
        row.textContent = `${entry.row.id} — ${evidenceLabel(entry.row.means)} · ${
          evidenceLabel(entry.row.motive)
        } · ${evidenceLabel(entry.row.opportunity)}`;
        fieldset.append(row);
      }
      element.append(fieldset);
    }

    const summary = field('deduction-summary', `Sospechas restantes: ${state.remaining.length}`);
    element.append(summary);
    for (const name of state.inconsistentGrids) {
      element.append(field('deduction-inconsistency', `Inconsistencia detectada: todas las sospechas del ${name} han sido eliminadas.`));
    }
    if (state.completeInconsistency) {
      element.append(
        field(
          'deduction-inconsistency',
          'Inconsistencia completa: todas las sospechas han sido eliminadas. Revise sus selecciones de evidencia.',
        ),
      );
    }

    const mole = document.createElement('div');
    mole.dataset.role = 'mole-status';
    const revealed = revealedMole(run);
    if (readMoleRevealed(run)) {
      mole.textContent = revealed
        ? `Topo identificado: ${revealed.gridName} — ${revealed.row.id}. Evidencia: ${[
            revealed.row.means,
            revealed.row.motive,
            revealed.row.opportunity,
          ]
            .map(evidenceLabel)
            .join(', ')}`
        : 'Topo identificado.';
    } else {
      mole.textContent = 'El topo permanece oculto.';
    }
    element.append(mole);
  }

  function render(run: CampaignRun, readOnly: boolean): void {
    currentRun = run;
    element.replaceChildren();
    renderEvidence(run, readOnly);
    renderSecrets(run, readOnly);
    renderGrids(run);
  }

  function appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (!CAMPAIGN_008_SCENARIO_KEYS.includes(key)) return;
    const entry = run.scenarios[key];
    if (entry === undefined) return;
    const editable = run.status === 'IN_PROGRESS' && entry.status === 'CURRENT';

    if (key === 'scenario1') {
      const group = scenarioFieldset('total-threat-group', 'Total de amenazas en juego');
      group.append(
        scenarioInstruction(
          'Anota el número total de Esbirros y Planes secundarios que estén en juego.',
        ),
      );
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.dataset.role = 'total-threat';
      input.setAttribute('aria-label', 'Total de amenazas en juego');
      input.value = String(readTotalThreat(run));
      input.disabled = !editable;
      input.addEventListener('change', () => {
        applyOptionResult(setTotalThreat(run, Number(input.value)), handlers);
      });
      group.append(input);
      container.append(group);
    }

    if (key === 'scenario2') {
      const group = scenarioFieldset('rescued-captives-group', 'Cautivos rescatados');
      group.append(
        scenarioInstruction(
          'Indica el número de Aliados «Cautivo rescatado» que estén en juego.',
        ),
      );
      const select = document.createElement('select');
      select.dataset.role = 'rescued-captives';
      select.setAttribute('aria-label', 'Cautivos rescatados');
      for (const value of [0, 1, 2, 3, 4]) select.append(new Option(String(value), String(value)));
      select.value = String(readRescuedCaptives(run));
      select.disabled = !editable;
      select.addEventListener('change', () => {
        applyOptionResult(setRescuedCaptives(run, Number(select.value)), handlers);
      });
      group.append(select);
      container.append(group);
    }

    if (key === 'scenario3') {
      const upgrades = readAdaptoidUpgrades(run);
      const fieldset = document.createElement('fieldset');
      fieldset.dataset.role = 'adaptoid-upgrades';
      const legend = document.createElement('legend');
      legend.textContent = 'Entornos de Adaptoides';
      fieldset.append(legend);
      fieldset.append(
        scenarioInstruction('Marca cada Entorno de Adaptoide que esté en juego.'),
      );
      for (const upgrade of Object.keys(upgrades) as (keyof typeof upgrades)[]) {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.dataset.role = 'adaptoid-upgrade';
        input.dataset.field = upgrade;
        input.checked = upgrades[upgrade];
        input.disabled = !editable;
        input.addEventListener('change', () => {
          applyOptionResult(setAdaptoidUpgrade(run, upgrade, input.checked), handlers);
        });
        fieldset.append(labelWith(ADAPTOID_UPGRADE_LABELS[upgrade], input));
      }
      container.append(fieldset);
    }

    if (key === 'scenario4') {
      const selected = readSurvivingThunderbolts(run);
      const fieldset = document.createElement('fieldset');
      fieldset.dataset.role = 'surviving-thunderbolts';
      const legend = document.createElement('legend');
      legend.textContent = 'Thunderbolts supervivientes';
      fieldset.append(legend);
      fieldset.append(
        scenarioInstruction(
          'Marca cada Esbirro Thunderbolt que esté en juego; si ninguno sobrevivió, marca «Ninguno sobrevivió».',
        ),
      );
      for (const definition of THUNDERBOLTS) {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.dataset.role = 'surviving-thunderbolt';
        input.dataset.thunderbolt = definition.thunderbolt;
        input.checked = selected.includes(definition.thunderbolt);
        input.disabled = !editable;
        input.addEventListener('change', () => {
          const values = selected.includes(definition.thunderbolt)
            ? selected.filter((value) => value !== definition.thunderbolt)
            : [...selected, definition.thunderbolt];
          applyOptionResult(setSurvivingThunderbolts(run, values), handlers);
        });
        fieldset.append(labelWith(definition.spanishName, input));
      }
      const none = document.createElement('input');
      none.type = 'checkbox';
      none.dataset.role = 'no-surviving-thunderbolts';
      none.checked = Array.isArray(entry.survivingThunderbolts) && selected.length === 0;
      none.disabled = !editable;
      none.addEventListener('change', () => {
        applyOptionResult(setSurvivingThunderbolts(run, []), handlers);
      });
      fieldset.append(labelWith('Ninguno sobrevivió', none));
      container.append(fieldset);
    }

    if (key === 'scenario5') {
      const guessGroup = scenarioFieldset('mole-guess-group', '¿Acertó el topo?');
      guessGroup.append(
        scenarioInstruction(
          'Indica si tu acusación coincide con el topo real. Si eliges «Sí» y aún quedan varias sospechas posibles, se pedirá confirmación.',
        ),
      );
      const choose = document.createElement('select');
      choose.dataset.role = 'guessed-mole';
      choose.setAttribute('aria-label', '¿Acertó el topo?');
      choose.append(new Option('Sin responder', ''));
      choose.append(new Option('Sí', 'true'));
      choose.append(new Option('No', 'false'));
      const guessed = readGuessedMole(run);
      choose.value = guessed === null ? '' : String(guessed);
      choose.disabled = !editable;
      choose.addEventListener('change', () => {
        const value = choose.value === '' ? null : choose.value === 'true';
        if (value === true && deriveDeduction(run).remaining.length > 1) {
          if (!deps.confirm(GUESS_CONFIRMATION)) {
            choose.value = guessed === null ? '' : String(guessed);
            return;
          }
        }
        applyOptionResult(setGuessedMole(run, value), handlers);
      });
      guessGroup.append(choose);
      container.append(guessGroup);

      const extraGroup = scenarioFieldset(
        'extra-attempts-group',
        '¿Se necesitó más de un intento?',
      );
      extraGroup.append(
        scenarioInstruction(
          'Marca esta casilla si necesitaste más de un intento para identificar al topo. Es un registro opcional.',
        ),
      );
      const extra = document.createElement('input');
      extra.type = 'checkbox';
      extra.dataset.role = 'needed-extra-attempts';
      extra.checked = readNeededExtraAttempts(run);
      extra.disabled = !editable;
      extra.addEventListener('change', () => {
        applyOptionResult(setNeededExtraAttempts(run, extra.checked), handlers);
      });
      extraGroup.append(extra);
      container.append(extraGroup);

      const evidenceGroup = scenarioFieldset('evidence-group', 'Cartas de evidencia');
      evidenceGroup.append(
        scenarioInstruction(
          'Cada carta aporta información sobre el topo. «Añadir carta de evidencia» reparte una carta al azar del sobre de S.H.I.E.L.D. (máximo 2).',
        ),
      );
      const assigned = readAssignedEvidence(run);
      if (assigned.length > 0) {
        const list = document.createElement('ul');
        list.dataset.role = 'scenario5-evidence';
        for (const id of assigned) {
          const item = document.createElement('li');
          item.textContent = evidenceLabel(id);
          list.append(item);
        }
        evidenceGroup.append(list);
      }

      const allEarlierSuccessful = ['scenario1', 'scenario2', 'scenario3', 'scenario4'].every(
        (scenarioKey) => run.scenarios[scenarioKey]?.status === 'SUCCESSFUL',
      );
      if (allEarlierSuccessful) {
        const add = action('add-scenario5-evidence', 'Añadir carta de evidencia');
        add.disabled =
          !editable ||
          assigned.length >= 2 ||
          availableEvidence(run).length === 0;
        add.addEventListener('click', () => {
          applyOptionResult(addScenario5Evidence(run, deps.random), handlers);
        });
        evidenceGroup.append(add);
      }
      container.append(evidenceGroup);
    }
  }

  function appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void {
    if (!CAMPAIGN_008_SCENARIO_KEYS.includes(key)) return;

    if (key === 'scenario1') {
      container.append(
        field('total-threat-summary', `Total de amenazas en juego: ${readTotalThreat(run)}`),
      );
    }

    if (key === 'scenario2') {
      container.append(
        field('rescued-captives-summary', `Cautivos rescatados: ${readRescuedCaptives(run)}`),
      );
    }

    if (key === 'scenario3') {
      const upgrades = readAdaptoidUpgrades(run);
      const selected = (Object.keys(upgrades) as (keyof typeof upgrades)[])
        .filter((upgrade) => upgrades[upgrade])
        .map((upgrade) => ADAPTOID_UPGRADE_LABELS[upgrade]);
      container.append(
        field(
          'adaptoid-upgrades-summary',
          `Mejoras de Adaptoide: ${selected.length === 0 ? 'Ninguna' : selected.join(', ')}`,
        ),
      );
    }

    if (key === 'scenario4') {
      const names = readSurvivingThunderbolts(run).map(
        (thunderbolt) => thunderboltSpanishName(thunderbolt) ?? thunderbolt,
      );
      container.append(
        field(
          'surviving-thunderbolts-summary',
          `Thunderbolts supervivientes: ${
            names.length === 0 ? 'Ninguno sobrevivió' : names.join(', ')
          }`,
        ),
      );
    }

    if (key === 'scenario5') {
      const guessed = readGuessedMole(run);
      container.append(
        field(
          'guessed-mole-summary',
          `¿Acertó el topo?: ${guessed === null ? 'Sin responder' : guessed ? 'Sí' : 'No'}`,
        ),
        field(
          'needed-extra-attempts-summary',
          `¿Se necesitó más de un intento?: ${readNeededExtraAttempts(run) ? 'Sí' : 'No'}`,
        ),
      );
      const evidenceNames = readAssignedEvidence(run).map(evidenceLabel);
      container.append(
        field(
          'scenario5-evidence-summary',
          `Evidencias del escenario 5: ${
            evidenceNames.length === 0 ? 'Ninguna' : evidenceNames.join(', ')
          }`,
        ),
      );
    }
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
    container.dataset.role = 'campaign-008-scenario-controls';
    container.dataset.scenario = key;

    if (!readOnly && run.status === 'IN_PROGRESS' && entry.status === 'SUCCESSFUL') {
      if (isLastSuccessful008Scenario(run, key)) {
        const reopen = action('reopen-scenario', 'Reabrir escenario');
        reopen.dataset.scenario = key;
        reopen.addEventListener('click', () => {
          if (!deps.confirm(REOPEN_CONFIRMATION)) return;
          commit((current) => reopenCampaign008Scenario(current, key));
        });
        container.append(reopen);
      }
      const revert = action('revert-scenario', 'Revertir a pendiente');
      revert.dataset.scenario = key;
      revert.addEventListener('click', () => {
        if (!deps.confirm(REVERT_CONFIRMATION)) return;
        commit((current) => revertCampaign008Scenario(current, key));
      });
      container.append(revert);
    }

    row.append(container);
  }

  function validateScenarioSuccess(run: CampaignRun, key: string): string | undefined {
    return scenarioSuccessBlocked(run, key);
  }

  return {
    element,
    render,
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
