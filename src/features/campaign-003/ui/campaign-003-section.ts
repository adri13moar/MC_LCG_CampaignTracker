import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import {
  campaign003FlagsForScenario,
  readCampaign003Flag,
  setCampaign003Flag,
} from '../domain/flags';
import {
  isLastSuccessfulCampaign003Scenario,
  reopenCampaign003Scenario,
  revertCampaign003Scenario,
} from '../domain/reversion';
import type { Campaign003ReversionError } from '../domain/reversion';

export interface Campaign003SectionDeps {
  /** Persists the next run. Returns false when the shared save policy failed. */
  save(next: CampaignRun): Promise<boolean>;
  confirm(message: string): boolean;
  notify(message: string): void;
}

export interface Campaign003Section {
  appendScenarioControls(row: HTMLElement, run: CampaignRun, key: string, readOnly: boolean): void;
  appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void;
  appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void;
  dispose(): void;
}

type SectionError = Campaign003ReversionError | 'UNKNOWN_FLAG' | 'FLAG_NOT_EDITABLE';

type SectionMutationResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: SectionError };

const MESSAGES: Record<SectionError, string> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  SCENARIO_NOT_SUCCESSFUL: 'El escenario no se puede revertir.',
  NOT_LAST_SUCCESSFUL: 'Solo se puede reabrir el último escenario superado.',
  UNKNOWN_FLAG: 'Ese registro de campaña no existe.',
  FLAG_NOT_EDITABLE: 'Ese registro no se puede editar en este momento.',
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

export function createCampaign003Section(deps: Campaign003SectionDeps): Campaign003Section {
  let currentRun: CampaignRun | undefined;
  let pending: Promise<void> = Promise.resolve();

  /**
   * Serializes mutations so each one starts from the latest saved run. Without
   * this, two rapid toggles on the pre-render DOM can lose the first write.
   */
  function commit(
    operation: (run: CampaignRun) => SectionMutationResult,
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
        const next = result.run;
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
      })
      .catch(() => undefined);
  }

  function appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    const flags = campaign003FlagsForScenario(key);
    if (flags.length === 0) return;

    const entry = run.scenarios[key];
    const fieldset = document.createElement('fieldset');
    fieldset.dataset.role = 'campaign-003-flags';
    const legend = document.createElement('legend');
    legend.textContent = 'Registro de campaña';
    fieldset.append(legend);

    const editable = run.status === 'IN_PROGRESS' && entry?.status === 'CURRENT';
    for (const flag of flags) {
      const label = document.createElement('label');
      label.append(flag.label);
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.role = 'campaign-003-flag';
      checkbox.dataset.field = flag.field;
      checkbox.checked = readCampaign003Flag(entry, flag.field);
      checkbox.disabled = !editable;
      checkbox.addEventListener('change', () => {
        const result = setCampaign003Flag(run, key, flag.field, checkbox.checked);
        if (result.ok) {
          handlers.apply(result.run);
          return;
        }
        handlers.notify(MESSAGES[result.error]);
      });
      label.append(checkbox);
      fieldset.append(label);
    }
    container.append(fieldset);
  }

  function appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void {
    const flags = campaign003FlagsForScenario(key);
    if (flags.length === 0) return;

    const entry = run.scenarios[key];
    const checked = flags.filter((flag) => readCampaign003Flag(entry, flag.field));
    const summary = document.createElement('span');
    summary.dataset.field = 'campaign-003-log';
    summary.textContent =
      checked.length === 0
        ? 'Sin registros de campaña.'
        : `Registro de campaña: ${checked.map((flag) => flag.label).join(', ')}`;
    container.append(summary);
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
    container.dataset.role = 'campaign-003-scenario-controls';
    container.dataset.scenario = key;

    if (!readOnly && run.status === 'IN_PROGRESS' && entry.status === 'SUCCESSFUL') {
      if (isLastSuccessfulCampaign003Scenario(run, key)) {
        const reopen = action('reopen-scenario', 'Reabrir escenario');
        reopen.dataset.scenario = key;
        reopen.addEventListener('click', () => {
          if (!deps.confirm(REOPEN_CONFIRMATION)) return;
          commit((current) => reopenCampaign003Scenario(current, key));
        });
        container.append(reopen);
      }
      const revert = action('revert-scenario', 'Revertir a pendiente');
      revert.dataset.scenario = key;
      revert.addEventListener('click', () => {
        if (!deps.confirm(REVERT_CONFIRMATION)) return;
        commit((current) => revertCampaign003Scenario(current, key));
      });
      container.append(revert);
    }

    row.append(container);
  }

  return {
    appendScenarioControls,
    appendScenarioOptions,
    appendScenarioSummary,
    dispose() {
      currentRun = undefined;
    },
  };
}
