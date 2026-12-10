import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { MARAUDERS, PLAYER_SIDE_SCHEMES, marauderSpanishName } from '../domain/catalogs';
import {
  drawScenario2Marauder,
  resetDefeatedMarauders,
  setDefeatedMarauder,
} from '../domain/marauders';
import { setHopeDamage, setSavedMorlocks } from '../domain/morlocks';
import { setSideSchemeAchieved, setSideSchemeScenario } from '../domain/side-schemes';
import {
  isLastSuccessful006Scenario,
  reopenCampaign006Scenario,
  revertCampaign006Scenario,
} from '../domain/reversion';
import type { ReversionError } from '../domain/reversion';
import {
  campaign006SuccessBlock,
  readDefeatedMarauders,
  readHopeDamage,
  readMarauderScenario2,
  readPlayerSideSchemes,
  readSavedMorlocks,
} from '../domain/run-fields';

export interface Campaign006SectionDeps {
  save(next: CampaignRun): Promise<boolean>;
  notify(message: string): void;
  confirm(message: string): boolean;
  random?: () => number;
}

export interface Campaign006Section {
  element: HTMLElement;
  render(run: CampaignRun, readOnly: boolean): void;
  appendScenarioControls(row: HTMLElement, run: CampaignRun, key: string, readOnly: boolean): void;
  isSuccessBlocked(run: CampaignRun, key: string): string | undefined;
  dispose(): void;
}

type SectionResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  SCENARIO_NOT_EDITABLE: 'Ese dato no se puede editar en este momento.',
  UNKNOWN_MARAUDER: 'El merodeador no es válido.',
  MARAUDER_ALREADY_SELECTED: 'Ese merodeador ya está seleccionado.',
  INVALID_SLOT: 'La posición del merodeador no es válida.',
  MARAUDERS_INCOMPLETE: 'Selecciona tres merodeadores únicos antes de realizar la tirada.',
  ALREADY_DRAWN: 'Ya se ha realizado la tirada del escenario 2.',
  NO_MARAUDERS_AVAILABLE: 'No quedan merodeadores disponibles.',
  INVALID_MORLOCKS: 'Los morlocks a salvo deben ser un valor entre 1 y 4.',
  INVALID_HOPE_DAMAGE: 'El daño de Hope Summers debe ser un valor entre 0 y 3.',
  UNKNOWN_SCHEME: 'El plan secundario no es válido.',
  SCHEME_LOCKED: 'Ese plan secundario está bloqueado.',
  SCENARIO_NOT_CURRENT: 'Ese escenario no está en curso.',
  SCHEME_NOT_ASSIGNED: 'Asigna un escenario antes de marcar el plan.',
  SCENARIO_NOT_SUCCESSFUL: 'El escenario no se puede revertir.',
  NOT_LAST_SUCCESSFUL: 'Solo se puede reabrir el último escenario superado.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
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

function field(name: string, text: string): HTMLElement {
  const span = document.createElement('span');
  span.dataset.field = name;
  span.textContent = text;
  return span;
}

function checkbox(
  labelText: string,
  checked: boolean,
  disabled: boolean,
  role: string,
  data: Record<string, string>,
  onChange: (checked: boolean) => void,
): HTMLLabelElement {
  const label = document.createElement('label');
  label.append(labelText);
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.dataset.role = role;
  for (const [key, value] of Object.entries(data)) input.dataset[key] = value;
  input.checked = checked;
  input.disabled = disabled;
  input.addEventListener('change', () => onChange(input.checked));
  label.append(input);
  return label;
}

export function createCampaign006Section(deps: Campaign006SectionDeps): Campaign006Section {
  const element = document.createElement('section');
  element.dataset.role = 'campaign-006-section';

  let currentRun: CampaignRun | undefined;
  let pending: Promise<void> = Promise.resolve();

  function commit(operation: (run: CampaignRun) => SectionResult): void {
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
      })
      .catch(() => undefined);
  }

  function appendMarauders(run: CampaignRun, readOnly: boolean): void {
    const heading = document.createElement('h3');
    heading.textContent = 'Merodeadores derrotados';
    element.append(heading);

    const selected = readDefeatedMarauders(run);
    const editable = !readOnly && run.status === 'IN_PROGRESS' && run.scenarios.scenario1?.status === 'CURRENT';
    for (let slot = 0; slot < 3; slot += 1) {
      const label = document.createElement('label');
      label.append(`Merodeador ${slot + 1}`);
      const select = document.createElement('select');
      select.dataset.role = 'marauder-select';
      select.dataset.slot = String(slot);
      select.append(new Option('Sin asignar', ''));
      for (const definition of MARAUDERS) {
        const taken = selected.some(
          (marauder, position) => marauder === definition.marauder && position !== slot,
        );
        if (taken) continue;
        select.append(new Option(definition.spanishName, definition.marauder));
      }
      select.value = selected[slot] ?? '';
      select.disabled = !editable || slot > selected.length;
      select.addEventListener('change', () => {
        const value = select.value === '' ? null : (select.value as never);
        commit((current) => setDefeatedMarauder(current, slot, value));
      });
      label.append(select);
      element.append(label);
    }

    const reset = action('reset-marauders', 'Reiniciar merodeadores');
    reset.disabled = !editable;
    reset.addEventListener('click', () => commit((current) => resetDefeatedMarauders(current)));
    element.append(reset);

    const draw = readMarauderScenario2(run);
    const drawLabel = field(
      'marauder-scenario2',
      `Merodeador del Escenario 2: ${draw === null ? '—' : (marauderSpanishName(draw) ?? draw)}`,
    );
    element.append(drawLabel);

    const random = action('marauder-random', 'Aleatorio');
    random.disabled =
      readOnly ||
      run.status !== 'IN_PROGRESS' ||
      run.scenarios.scenario2?.status !== 'CURRENT' ||
      selected.length !== 3 ||
      draw !== null;
    random.addEventListener('click', () => {
      commit((current) => {
        const result = drawScenario2Marauder(current, deps.random);
        return result.ok ? { ok: true, run: result.run } : result;
      });
    });
    element.append(random);
  }

  function appendMorlocksAndHope(run: CampaignRun, readOnly: boolean): void {
    const morlocks = document.createElement('label');
    morlocks.append('Morlocks a salvo');
    const select = document.createElement('select');
    select.dataset.role = 'saved-morlocks';
    select.append(new Option('Sin asignar', ''));
    for (const value of [1, 2, 3, 4]) {
      select.append(new Option(String(value), String(value)));
    }
    const stored = readSavedMorlocks(run);
    select.value = stored === null ? '' : String(stored);
    select.disabled =
      readOnly || run.status !== 'IN_PROGRESS' || run.scenarios.scenario1?.status !== 'CURRENT';
    select.addEventListener('change', () => {
      const value = select.value === '' ? null : Number(select.value);
      commit((current) => setSavedMorlocks(current, value));
    });
    morlocks.append(select);
    element.append(morlocks);

    for (const scenarioNumber of [3, 4] as const) {
      const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
      const editable = status === 'CURRENT' || status === 'SUCCESSFUL';
      const label = document.createElement('label');
      label.append(`Daño de Hope Summers (Escenario ${scenarioNumber})`);
      const hope = document.createElement('select');
      hope.dataset.role = 'hope-damage';
      hope.dataset.scenario = String(scenarioNumber);
      for (const value of [0, 1, 2, 3]) {
        hope.append(new Option(String(value), String(value)));
      }
      hope.value = String(readHopeDamage(run, scenarioNumber));
      hope.disabled = readOnly || run.status !== 'IN_PROGRESS' || !editable;
      hope.addEventListener('change', () => {
        const value = Number(hope.value);
        commit((current) => setHopeDamage(current, scenarioNumber, value));
      });
      label.append(hope);
      element.append(label);
    }
  }

  function appendSideSchemes(run: CampaignRun, readOnly: boolean): void {
    const heading = document.createElement('h3');
    heading.textContent = 'Planes secundarios de jugador';
    element.append(heading);

    const rows = readPlayerSideSchemes(run);
    rows.forEach((row, index) => {
      const definition = PLAYER_SIDE_SCHEMES[index];
      const container = document.createElement('div');
      container.dataset.role = 'side-scheme-row';
      container.dataset.key = row.schemeKey;

      container.append(field('side-scheme-name', definition.schemeName));
      container.append(field('side-scheme-encounter', definition.encounterCard));
      container.append(field('side-scheme-environment', definition.environment));

      const label = document.createElement('label');
      label.append('Escenario elegido');
      const select = document.createElement('select');
      select.dataset.role = 'side-scheme-scenario';
      select.append(new Option('Sin asignar', ''));
      for (const scenarioNumber of [1, 2, 3, 4, 5]) {
        select.append(new Option(String(scenarioNumber), String(scenarioNumber)));
      }
      select.value = row.chosenScenario === null ? '' : String(row.chosenScenario);
      const assignedStatus =
        row.chosenScenario === null
          ? undefined
          : run.scenarios[`scenario${row.chosenScenario}`]?.status;
      select.disabled =
        readOnly ||
        run.status !== 'IN_PROGRESS' ||
        row.isLocked ||
        (row.chosenScenario !== null && assignedStatus !== 'CURRENT');
      select.addEventListener('change', () => {
        const value = select.value === '' ? null : Number(select.value);
        commit((current) => setSideSchemeScenario(current, index, value));
      });
      label.append(select);
      container.append(label);

      const status =
        row.chosenScenario === null
          ? undefined
          : run.scenarios[`scenario${row.chosenScenario}`]?.status;
      const achievedEditable = status === 'CURRENT' || status === 'SUCCESSFUL';
      container.append(
        checkbox(
          '¿Conseguida?',
          row.isAchieved,
          readOnly || run.status !== 'IN_PROGRESS' || row.isLocked || row.chosenScenario === null || !achievedEditable,
          'side-scheme-achieved',
          { key: row.schemeKey },
          (checked) => commit((current) => setSideSchemeAchieved(current, index, checked)),
        ),
      );

      if (row.isLocked) {
        const locked = field('side-scheme-locked', 'Bloqueado');
        locked.dataset.role = 'side-scheme-locked';
        container.append(locked);
      }
      element.append(container);
    });
  }

  function render(run: CampaignRun, readOnly: boolean): void {
    currentRun = run;
    element.replaceChildren();
    appendMarauders(run, readOnly);
    appendMorlocksAndHope(run, readOnly);
    appendSideSchemes(run, readOnly);
  }

  function commitReversion(
    operation: (run: CampaignRun) =>
      | { ok: true; run: CampaignRun }
      | { ok: false; error: ReversionError },
  ): void {
    commit((current) => operation(current));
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
    container.dataset.role = 'campaign-006-scenario-controls';
    container.dataset.scenario = key;

    const blocked = isSuccessBlocked(run, key);
    if (blocked !== undefined && !readOnly) {
      const message = document.createElement('p');
      message.dataset.role = 'success-blocked';
      message.textContent = blocked;
      container.append(message);
    }

    if (!readOnly && run.status === 'IN_PROGRESS' && entry.status === 'SUCCESSFUL') {
      if (isLastSuccessful006Scenario(run, key)) {
        const reopen = action('reopen-scenario', 'Reabrir escenario');
        reopen.dataset.scenario = key;
        reopen.addEventListener('click', () => {
          if (!deps.confirm(REOPEN_CONFIRMATION)) return;
          commitReversion((current) => reopenCampaign006Scenario(current, key));
        });
        container.append(reopen);
      }
      const revert = action('revert-scenario', 'Revertir a pendiente');
      revert.dataset.scenario = key;
      revert.addEventListener('click', () => {
        if (!deps.confirm(REVERT_CONFIRMATION)) return;
        commitReversion((current) => revertCampaign006Scenario(current, key));
      });
      container.append(revert);
    }

    row.append(container);
  }

  function isSuccessBlocked(run: CampaignRun, key: string): string | undefined {
    return campaign006SuccessBlock(run, key);
  }

  return {
    element,
    render,
    appendScenarioControls,
    isSuccessBlocked,
    dispose() {
      currentRun = undefined;
      element.replaceChildren();
    },
  };
}
