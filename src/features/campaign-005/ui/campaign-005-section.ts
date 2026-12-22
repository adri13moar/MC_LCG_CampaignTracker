import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { scenarioFieldset, scenarioInstruction } from '../../campaign-run-detail/ui/scenario-option-groups';
import {
  CAPTURED_ALLIES,
  capturedAllySpanishName,
  setCapturedAlly,
  setRemovedAlliesNote,
  setScenarioDefeat,
} from '../domain/captured-allies';
import {
  FUTURE_PAST_CARDS,
  FUTURE_PAST_SCENARIOS,
  setFuturePastVictoryFlag,
  toggleFuturePastCard,
} from '../domain/future-past';
import type { EffectiveJubilee } from '../domain/jubilee';
import { readEffectiveJubilee, setJubileeInPlay, setJubileeRemoved } from '../domain/jubilee';
import {
  availableRoles,
  findRole,
  isRoleEditable,
  readRole,
  readRoleAspects,
  roleAspectLabels,
  roleRequirementMessage,
  selectRole,
} from '../domain/roles';
import {
  CAMPAIGN_005_DEFEATS,
  CAMPAIGN_005_VICTORY_DISPLAY,
  readCapturedAllies,
  readFuturePastAssignments,
  readFuturePastVictoryDisplay,
  readRoleUpgradesForScenario,
  readScenarioDefeats,
} from '../domain/run-fields';
import {
  availableUpgradeCards,
  isUpgradeUnlocked,
  randomUpgrade,
  toggleUpgrade,
} from '../domain/upgrades';

export interface Campaign005SectionDeps {
  save(next: CampaignRun): Promise<boolean>;
  notify(message: string): void;
  random?: () => number;
}

export interface Campaign005Section {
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
  isSuccessBlocked(run: CampaignRun, key: string): string | undefined;
  dispose(): void;
}

type SectionResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  UNKNOWN_PLAYER: 'No se encontró al jugador.',
  UNKNOWN_ROLE: 'El rol no es válido.',
  ROLE_NOT_EDITABLE: 'El rol solo se puede cambiar mientras el escenario 1 está en curso.',
  ROLE_ALREADY_TAKEN: 'Ese rol ya está asignado a otro jugador.',
  NO_ROLE: 'Selecciona un rol antes de usar sus mejoras.',
  UNKNOWN_CARD: 'Esa carta no es válida.',
  UPGRADES_LOCKED: 'Supera el escenario anterior para desbloquear estas mejoras.',
  SCENARIO_NOT_EDITABLE: 'Ese dato no se puede editar en este momento.',
  ALL_UPGRADES_USED: 'Todas las mejoras de este escenario ya están utilizadas.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  UNKNOWN_ALLY: 'El aliado no es válido.',
  UNKNOWN_DEFEAT: 'El registro de derrota no es válido.',
  JUBILEE_LOCKED: 'Júbilo ya está retirada por un escenario anterior.',
};

const OPTION_FALLBACK_ERROR = 'No se pudo aplicar el cambio de campaña.';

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

/** Side-scheme Spanish names as printed in the rulebook (D-197, FR-21). */
const DEFEAT_SCHEME_NAMES: Readonly<Record<string, string>> = {
  scenario1: 'Policías asustados',
  scenario2: 'El enemigo de mi enemigo',
  scenario3: 'Localizar a los prisioneros',
  scenario4: 'Ataque sorpresa',
  scenario5: 'La fortaleza de Magneto',
};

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

function scenarioNumberFromKey(key: string): number {
  return Number(key.replace('scenario', ''));
}

function jubileeInPlay(effective: EffectiveJubilee, scenarioNumber: number): boolean {
  if (scenarioNumber === 2) return effective.scenario2InPlay;
  if (scenarioNumber === 3) return effective.scenario3InPlay;
  return effective.scenario4InPlay;
}

export function createCampaign005Section(deps: Campaign005SectionDeps): Campaign005Section {
  const element = document.createElement('section');
  element.dataset.role = 'campaign-005-section';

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

  function render(run: CampaignRun, readOnly: boolean): void {
    currentRun = run;
    element.replaceChildren();
    element.append(heading(3, 'Futuro Pasado'));

    const matrix = document.createElement('fieldset');
    matrix.dataset.role = 'future-past-matrix';
    const matrixLegend = document.createElement('legend');
    matrixLegend.textContent = 'Mazo de Encuentros (Escenarios 1-4)';
    matrix.append(matrixLegend);
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    const cardHeader = document.createElement('th');
    cardHeader.scope = 'col';
    cardHeader.textContent = 'Carta';
    headerRow.append(cardHeader);
    for (const scenarioNumber of FUTURE_PAST_SCENARIOS) {
      const header = document.createElement('th');
      header.scope = 'col';
      header.textContent = `Escenario ${scenarioNumber}`;
      headerRow.append(header);
    }
    thead.append(headerRow);
    table.append(thead);
    const tbody = document.createElement('tbody');
    for (const definition of FUTURE_PAST_CARDS) {
      const row = document.createElement('tr');
      const nameCell = document.createElement('th');
      nameCell.scope = 'row';
      nameCell.textContent = definition.spanishName;
      row.append(nameCell);
      for (const scenarioNumber of FUTURE_PAST_SCENARIOS) {
        const cell = document.createElement('td');
        const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
        const editable = status === 'CURRENT' || status === 'SUCCESSFUL';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.dataset.role = 'future-past-card';
        input.dataset.card = definition.card;
        input.dataset.scenario = String(scenarioNumber);
        input.setAttribute(
          'aria-label',
          `${definition.spanishName} — Escenario ${scenarioNumber}`,
        );
        input.checked = readFuturePastAssignments(run, scenarioNumber).includes(definition.card);
        input.disabled = readOnly || !editable;
        input.addEventListener('change', () =>
          commit((current) => toggleFuturePastCard(current, scenarioNumber, definition.card)),
        );
        cell.append(input);
        row.append(cell);
      }
      tbody.append(row);
    }
    table.append(tbody);
    matrix.append(table);
    element.append(matrix);

    const victory = document.createElement('fieldset');
    victory.dataset.role = 'victory-display';
    const legend = document.createElement('legend');
    legend.textContent = 'Zona de victoria (Escenarios 1-4)';
    victory.append(legend);
    const flags = readFuturePastVictoryDisplay(run);
    for (const definition of CAMPAIGN_005_VICTORY_DISPLAY) {
      victory.append(
        checkbox(
          definition.label,
          flags[definition.field],
          readOnly,
          'victory-flag',
          { field: definition.field },
          (checked) =>
            commit((current) => setFuturePastVictoryFlag(current, definition.field, checked)),
        ),
      );
    }
    element.append(victory);
  }

  function appendPlayerControls(
    panel: HTMLElement,
    run: CampaignRun,
    player: PlayerData,
    readOnly: boolean,
  ): void {
    currentRun = run;
    const container = document.createElement('div');
    container.dataset.role = 'campaign-005-role';
    container.dataset.player = String(player.playerNumber);

    const label = document.createElement('label');
    label.append('Rol');
    const select = document.createElement('select');
    select.dataset.role = 'role-select';
    select.dataset.player = String(player.playerNumber);
    select.append(new Option('Selecciona un rol', ''));
    const roles = availableRoles(run, player.playerNumber);
    for (const roleKey of roles) {
      const role = findRole(roleKey);
      if (role) select.append(new Option(role.spanishName, role.role));
    }
    const currentRole = readRole(player);
    if (currentRole !== undefined && !roles.includes(currentRole)) {
      const role = findRole(currentRole);
      if (role) select.append(new Option(role.spanishName, role.role));
    }
    select.value = currentRole ?? '';
    select.disabled = readOnly || !isRoleEditable(run);
    select.addEventListener('change', () => {
      if (select.value === '') return;
      const role = select.value as never;
      commit((current) => selectRole(current, player.playerNumber, role));
    });
    label.append(select);
    container.append(label);
    container.append(
      field('role-aspects', roleAspectLabels(readRoleAspects(player)).join(' + ') || '—'),
    );
    panel.append(container);
  }

  function applyModalResult(
    result: SectionResult,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (result.ok) {
      handlers.apply(result.run);
      return;
    }
    handlers.notify(MESSAGES[result.error] ?? OPTION_FALLBACK_ERROR);
  }

  function isModalScenarioEditable(run: CampaignRun, key: string): boolean {
    return run.status === 'IN_PROGRESS' && run.scenarios[key]?.status === 'CURRENT';
  }

  function appendDefeatOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    const definition = CAMPAIGN_005_DEFEATS.find((defeat) => defeat.scenario === key);
    if (definition === undefined) return;
    const group = scenarioFieldset(
      'scenario-defeat-group',
      DEFEAT_SCHEME_NAMES[key] ?? definition.label,
    );
    group.append(
      scenarioInstruction(
        key === 'scenario5'
          ? 'Marca esta casilla si el Plan secundario ha sido derrotado. Es un registro informativo: no habilita mejoras.'
          : 'Marca esta casilla si el Plan secundario ha sido derrotado. Si está marcada, cada jugador cogerá 1 Mejora al azar del conjunto de su función en el siguiente escenario.',
      ),
    );
    group.append(
      checkbox(
        definition.label,
        readScenarioDefeats(run)[definition.field],
        !isModalScenarioEditable(run, key),
        'scenario-defeat',
        { field: definition.field },
        (checked) =>
          applyModalResult(setScenarioDefeat(run, definition.field, checked), handlers),
      ),
    );
    container.append(group);
  }

  function appendUpgradeOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    const scenarioNumber = scenarioNumberFromKey(key);
    const unlocked = isUpgradeUnlocked(run, scenarioNumber);
    const editable = isModalScenarioEditable(run, key);

    for (const player of run.players) {
      if (player.role === undefined) continue;
      const role = findRole(player.role);
      if (role === undefined) continue;

      const fieldset = document.createElement('fieldset');
      fieldset.dataset.role = 'role-upgrades';
      fieldset.dataset.player = String(player.playerNumber);
      fieldset.dataset.scenario = key;
      const legend = document.createElement('legend');
      legend.textContent = `Mejoras de función (Escenario ${scenarioNumber}) — ${player.playerName}`;
      fieldset.append(legend);
      fieldset.append(
        scenarioInstruction(
          'Marca las Mejoras de función que hayas usado. Todas las que empezaron el escenario en juego se retiran al finalizarlo, se hayan usado o no.',
        ),
      );

      const used = readRoleUpgradesForScenario(player, scenarioNumber);
      for (const card of role.cards) {
        fieldset.append(
          checkbox(
            card.spanishName,
            used.includes(card.cardNumber),
            !unlocked || !editable,
            'role-upgrade',
            { card: String(card.cardNumber) },
            () =>
              applyModalResult(
                toggleUpgrade(run, player.playerNumber, scenarioNumber, card.cardNumber),
                handlers,
              ),
          ),
        );
      }

      const random = action('random-upgrade', 'Aleatorio');
      random.dataset.player = String(player.playerNumber);
      random.disabled =
        !unlocked ||
        !editable ||
        availableUpgradeCards(run, player.playerNumber, scenarioNumber).length === 0;
      random.addEventListener('click', () => {
        applyModalResult(
          randomUpgrade(run, player.playerNumber, scenarioNumber, deps.random),
          handlers,
        );
      });
      fieldset.append(random);
      container.append(fieldset);
    }
  }

  function appendJubileeOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (key !== 'scenario2' && key !== 'scenario3' && key !== 'scenario4') return;
    const scenarioNumber = scenarioNumberFromKey(key) as 2 | 3 | 4;
    const editable = isModalScenarioEditable(run, key);
    const effective = readEffectiveJubilee(run);

    const inPlayLocked =
      scenarioNumber === 3
        ? effective.scenario3InPlayLocked
        : scenarioNumber === 4 && effective.scenario4InPlayLocked;
    const inPlay = jubileeInPlay(effective, scenarioNumber);
    const inPlayGroup = scenarioFieldset('jubilee-in-play-group', 'Júbilo está en juego');
    inPlayGroup.append(
      scenarioInstruction('Marca esta casilla si Júbilo está en juego durante este escenario.'),
    );
    inPlayGroup.append(
      checkbox(
        `Júbilo está en juego (Escenario ${scenarioNumber})`,
        inPlay,
        !editable || inPlayLocked,
        'jubilee-in-play',
        { scenario: String(scenarioNumber) },
        (checked) =>
          applyModalResult(setJubileeInPlay(run, scenarioNumber, checked), handlers),
      ),
    );
    container.append(inPlayGroup);

    if (scenarioNumber >= 3) {
      const removedLocked =
        scenarioNumber === 4 ? effective.scenario4RemovedLocked : false;
      const removed =
        scenarioNumber === 3 ? effective.scenario3Removed : effective.scenario4Removed;
      const removedGroup = scenarioFieldset(
        'jubilee-removed-group',
        'Júbilo retirada de la campaña',
      );
      removedGroup.append(
        scenarioInstruction(
          'Marca esta casilla si Júbilo no está en juego: se retira de la campaña y las casillas «en juego» de este y los siguientes escenarios quedan bloqueadas.',
        ),
      );
      removedGroup.append(
        checkbox(
          `Júbilo retirada de la campaña (Escenario ${scenarioNumber})`,
          removed,
          !editable || removedLocked,
          'jubilee-removed',
          { scenario: String(scenarioNumber) },
          (checked) =>
            applyModalResult(
              setJubileeRemoved(run, scenarioNumber as 3 | 4, checked),
              handlers,
            ),
        ),
      );
      container.append(removedGroup);
    }
  }

  function appendAlliedOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (key === 'scenario2') {
      const editable = isModalScenarioEditable(run, key);
      const selected = readCapturedAllies(run).scenario2CapturedAllies;
      const fieldset = document.createElement('fieldset');
      fieldset.dataset.role = 'captured-allies';
      const legend = document.createElement('legend');
      legend.textContent = 'Aliados capturados (Escenario 2)';
      fieldset.append(legend);
      fieldset.append(
        scenarioInstruction('Marca cada Aliado CAUTIVO que haya entrado en juego.'),
      );
      for (const ally of CAPTURED_ALLIES) {
        fieldset.append(
          checkbox(
            ally.spanishName,
            selected.includes(ally.ally),
            !editable,
            'captured-ally',
            { ally: ally.ally },
            (checked) =>
              applyModalResult(setCapturedAlly(run, ally.ally, checked), handlers),
          ),
        );
      }
      container.append(fieldset);
      return;
    }

    if (key === 'scenario3') {
      const editable = isModalScenarioEditable(run, key);
      const group = scenarioFieldset('removed-allies-group', 'Aliados retirados de la campaña');
      group.append(
        scenarioInstruction(
          'Anota los Aliados que hayan terminado la partida debajo de «Localizar a los prisioneros» o «Rescatar a los cautivos». No podrán utilizarse durante el resto de la campaña.',
        ),
      );
      const textarea = document.createElement('textarea');
      textarea.dataset.role = 'removed-allies-note';
      textarea.setAttribute('aria-label', 'Aliados retirados de la campaña');
      textarea.value = readCapturedAllies(run).scenario3RemovedAllies;
      textarea.disabled = !editable;
      textarea.addEventListener('change', () => {
        const value = textarea.value;
        applyModalResult(setRemovedAlliesNote(run, value), handlers);
      });
      group.append(textarea);
      container.append(group);
    }
  }

  function appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void {
    if (run.scenarios[key] === undefined) return;
    appendDefeatOptions(container, run, key, handlers);
    appendUpgradeOptions(container, run, key, handlers);
    appendJubileeOptions(container, run, key, handlers);
    appendAlliedOptions(container, run, key, handlers);
  }

  function appendScenarioSummary(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
  ): void {
    const definition = CAMPAIGN_005_DEFEATS.find((defeat) => defeat.scenario === key);
    if (definition === undefined) return;

    const scenarioNumber = scenarioNumberFromKey(key);
    const defeats = readScenarioDefeats(run);
    container.append(
      field(
        'scenario-defeat',
        `${definition.label}: ${defeats[definition.field] ? 'Sí' : 'No'}`,
      ),
    );

    for (const player of run.players) {
      if (player.role === undefined) continue;
      const role = findRole(player.role);
      if (role === undefined) continue;
      const used = readRoleUpgradesForScenario(player, scenarioNumber);
      const names = used
        .map((cardNumber) => role.cards.find((card) => card.cardNumber === cardNumber)?.spanishName)
        .filter((name): name is string => name !== undefined);
      container.append(
        field(
          'role-upgrades',
          `Mejoras de función (Escenario ${scenarioNumber}) — ${player.playerName}: ${
            names.length > 0 ? names.join(', ') : 'Ninguna'
          }`,
        ),
      );
    }

    const effective = readEffectiveJubilee(run);

    if (key === 'scenario2') {
      const allies = readCapturedAllies(run).scenario2CapturedAllies;
      const names = allies
        .map((ally) => capturedAllySpanishName(ally) ?? ally)
        .join(', ');
      container.append(
        field('captured-allies', `Aliados capturados (Escenario 2): ${names || 'Ninguno'}`),
      );
    }

    if (key === 'scenario3') {
      const note = readCapturedAllies(run).scenario3RemovedAllies.trim();
      container.append(
        field(
          'removed-allies-note',
          `Aliados retirados de la campaña (Escenario 3): ${note || 'Ninguno'}`,
        ),
      );
    }

    if (key === 'scenario2' || key === 'scenario3' || key === 'scenario4') {
      const inPlay = jubileeInPlay(effective, scenarioNumber);
      container.append(
        field(
          'jubilee-in-play',
          `Júbilo está en juego (Escenario ${scenarioNumber}): ${inPlay ? 'Sí' : 'No'}`,
        ),
      );
    }

    if (key === 'scenario3' || key === 'scenario4') {
      const removed =
        key === 'scenario3' ? effective.scenario3Removed : effective.scenario4Removed;
      container.append(
        field(
          'jubilee-removed',
          `Júbilo retirada de la campaña (Escenario ${scenarioNumber}): ${
            removed ? 'Sí' : 'No'
          }`,
        ),
      );
    }
  }

  function appendScenarioControls(_row: HTMLElement, run: CampaignRun): void {
    currentRun = run;
  }

  function isSuccessBlocked(run: CampaignRun, key: string): string | undefined {
    if (key !== 'scenario1') return undefined;
    return roleRequirementMessage(run);
  }

  return {
    element,
    render,
    appendPlayerControls,
    appendScenarioControls,
    appendScenarioOptions,
    appendScenarioSummary,
    isSuccessBlocked,
    dispose() {
      currentRun = undefined;
      element.replaceChildren();
    },
  };
}
