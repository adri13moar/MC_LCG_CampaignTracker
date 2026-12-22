import type { CampaignRun, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import {
  availableCommunityServiceCards,
  selectCommunityServiceCard,
  selectRandomCommunityServiceCard,
} from '../domain/community-service';
import { canResetScenario, resetLastSuccessfulScenario, startFirstPendingScenario } from '../domain/frontier';
import type { Campaign004FrontierResult } from '../domain/frontier';
import { calculateScenarioReputation, setReputationCondition, setVictoryPoints } from '../domain/reputation';
import type { Campaign004MutationResult, ReputationConditionKey } from '../domain/reputation';
import {
  addLastOnesStandingVillain,
  finalReputationScoreProposal,
  inheritedLastOnesStanding,
  lightAtTheEndThreat,
  removeLastOnesStandingVillain,
  setFinalReputationScore,
  setWakingNightmareCount,
} from '../domain/scenario-assets';
import { CAMPAIGN_004_SCENARIO_KEYS } from '../domain/scenarios';
import { readReputationCalculator } from '../domain/run-fields';
import {
  COMMUNITY_SERVICE_CARDS,
  SINISTER_ASSAULT_VILLAINS,
  catalogCardBySetNumber,
} from '../data/catalogs';
import { campaign004ErrorMessage } from './campaign-004-messages';
import { scenarioFieldset, scenarioInstruction } from '../../campaign-run-detail/ui/scenario-option-groups';

export interface Campaign004UiDeps {
  apply(
    operation: (run: CampaignRun) => Campaign004MutationResult,
  ): Promise<boolean>;
  transition(result: Campaign004FrontierResult): Promise<boolean>;
  confirm(message: string): boolean;
  random?: () => number;
}

interface Campaign004OptionsDeps {
  random?: () => number;
}

const CONDITION_LABELS: Readonly<Record<ReputationConditionKey, string>> = {
  noMinionsInPlay: 'No hay Esbirros en juego',
  noSideSchemesInPlay: 'No hay Planes secundarios en juego',
  noMainSchemeThreat: 'No hay Amenaza sobre el Plan principal',
  under18AccelerationTokens: 'Hay menos de 1 ficha de Aceleración en juego',
  noHeroDefeated: 'Ningún Superhéroe ha sido derrotado',
};

const CALCULATOR_SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4'] as const;

function action(name: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = name;
  button.textContent = label;
  return button;
}

function field(role: string, value: string): HTMLElement {
  const element = document.createElement('span');
  element.dataset.role = role;
  element.textContent = value;
  return element;
}

function summaryText(container: HTMLElement, value: string): void {
  const element = document.createElement('span');
  element.textContent = value;
  container.append(element);
}

function scenarioEntry(run: CampaignRun, key: string): ScenarioEntry {
  return run.scenarios[key] ?? { status: 'PENDING' };
}

function isCalculatorScenarioKey(key: string): boolean {
  return (CALCULATOR_SCENARIO_KEYS as readonly string[]).includes(key);
}

function applyMutation(
  result: Campaign004MutationResult,
  handlers: ScenarioOptionsHandlers,
): void {
  if (result.ok) {
    handlers.apply(result.run);
    return;
  }
  handlers.notify(campaign004ErrorMessage(result.error));
}

function appendCalculatorOptions(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
  editable: boolean,
  handlers: ScenarioOptionsHandlers,
): void {
  const calculator = readReputationCalculator(scenarioEntry(run, key));
  const group = scenarioFieldset('reputation-calculator-group', 'Reputación del escenario');
  group.append(scenarioInstruction('Anota los Puntos de Victoria de la zona de victoria y marca cada condición que se cumpla para calcular la reputación del grupo.'));
  const victoryLabel = document.createElement('label');
  victoryLabel.textContent = 'Puntos de Victoria en la zona de victoria';
  const victory = document.createElement('input');
  victory.type = 'number';
  victory.min = '0';
  victory.step = '1';
  victory.dataset.role = 'victory-points';
  victory.dataset.scenario = key;
  victory.value = String(calculator.victoryPoints);
  victory.disabled = !editable;
  victory.addEventListener('change', () => {
    applyMutation(setVictoryPoints(run, key, Number(victory.value)), handlers);
  });
  victoryLabel.append(victory);
  group.append(victoryLabel);

  for (const [condition, labelText] of Object.entries(CONDITION_LABELS) as [ReputationConditionKey, string][]) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.role = 'reputation-condition';
    checkbox.dataset.scenario = key;
    checkbox.dataset.condition = condition;
    checkbox.checked = calculator[condition];
    checkbox.disabled = !editable;
    checkbox.addEventListener('change', () => {
      applyMutation(setReputationCondition(run, key, condition, checkbox.checked), handlers);
    });
    label.append(checkbox, document.createTextNode(labelText));
    group.append(label);
  }
  group.append(field('scenario-reputation-total', `Total de reputación: ${calculateScenarioReputation(scenarioEntry(run, key))}`));
  container.append(group);
}

function appendCommunityServiceOptions(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
  editable: boolean,
  handlers: ScenarioOptionsHandlers,
  random: (() => number) | undefined,
): void {
  const available = availableCommunityServiceCards(run, key);
  const group = scenarioFieldset('community-service-group', 'Servicios comunitarios');
  group.append(scenarioInstruction('Elige en la lista el Plan secundario del conjunto «Campaña – Servicios comunitarios» que esté en la zona de victoria. La lista solo muestra los que no se hayan elegido en otros escenarios.'));
  const label = document.createElement('label');
  label.textContent = 'Carta de Servicio Comunitario';
  const select = document.createElement('select');
  select.dataset.role = 'community-service';
  select.dataset.scenario = key;
  select.disabled = !editable;
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = 'Sin carta';
  select.append(empty);
  for (const card of available) {
    const option = document.createElement('option');
    option.value = card.setNumber;
    option.textContent = card.spanishName;
    select.append(option);
  }
  const stored = scenarioEntry(run, key).communityServiceCard;
  select.value = typeof stored === 'string' ? stored : '';
  select.addEventListener('change', () => {
    applyMutation(
      selectCommunityServiceCard(run, key, select.value || undefined),
      handlers,
    );
  });
  label.append(select);
  group.append(label);

  const randomButton = action('community-random', 'Aleatorio');
  randomButton.dataset.scenario = key;
  randomButton.disabled = !editable || available.length === 0;
  randomButton.addEventListener('click', () => {
    applyMutation(selectRandomCommunityServiceCard(run, key, random), handlers);
  });
  group.append(randomButton);
  container.append(group);
}

function appendNightmareOptions(
  container: HTMLElement,
  run: CampaignRun,
  editable: boolean,
  handlers: ScenarioOptionsHandlers,
): void {
  const stored = scenarioEntry(run, 'scenario3').wakingNightmareCount;
  const count = typeof stored === 'number' ? stored : 0;
  const group = scenarioFieldset('waking-nightmare-group', 'Pesadilla viviente');
  group.append(scenarioInstruction('Cuenta el total de cartas de Ilusión que haya en los mazos de los jugadores y anota esa cifra.'));
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.dataset.role = 'waking-nightmare';
  input.value = String(count);
  input.setAttribute('aria-label', 'Pesadilla viviente');
  input.disabled = !editable;
  input.addEventListener('change', () => {
    applyMutation(setWakingNightmareCount(run, Number(input.value)), handlers);
  });

  const decrement = action('nightmare-decrement', '−');
  decrement.disabled = !editable || count === 0;
  decrement.addEventListener('click', () => {
    applyMutation(setWakingNightmareCount(run, count - 1), handlers);
  });
  const increment = action('nightmare-increment', '+');
  increment.disabled = !editable;
  increment.addEventListener('click', () => {
    applyMutation(setWakingNightmareCount(run, count + 1), handlers);
  });
  group.append(input, decrement, increment);
  container.append(group);
}

function appendVillainOptions(
  container: HTMLElement,
  run: CampaignRun,
  editable: boolean,
  handlers: ScenarioOptionsHandlers,
): void {
  const lightGroup = scenarioFieldset('light-at-end-group', 'La luz al final del túnel');
  lightGroup.append(scenarioInstruction('La Amenaza inicial de este Plan secundario es la cifra anotada en «Pesadilla viviente» al ganar el escenario 3.'));
  lightGroup.append(field('light-at-end-threat', `Amenaza en «La luz al final del túnel»: ${lightAtTheEndThreat(run) ?? '—'}`));
  container.append(lightGroup);
  const stored = scenarioEntry(run, 'scenario4').lastOnesStanding;
  const selected = Array.isArray(stored) ? stored : [];
  const villainsGroup = scenarioFieldset('last-ones-standing-group', 'Últimos en pie');
  villainsGroup.append(scenarioInstruction('Anota los nombres de todos los Villanos que estén en juego al ganar el escenario.'));

  const list = document.createElement('ul');
  list.dataset.role = 'last-ones-standing';
  for (const villainName of selected) {
    const item = document.createElement('li');
    item.textContent = villainName;
    const remove = action('remove-villain', `Quitar ${villainName}`);
    remove.dataset.villain = villainName;
    remove.disabled = !editable;
    remove.addEventListener('click', () => {
      applyMutation(removeLastOnesStandingVillain(run, villainName), handlers);
    });
    item.append(remove);
    list.append(item);
  }
  villainsGroup.append(list);

  const select = document.createElement('select');
  select.dataset.role = 'villain-select';
  select.disabled = !editable || selected.length >= 6;
  for (const villain of SINISTER_ASSAULT_VILLAINS.filter((card) => !selected.includes(card.spanishName))) {
    const option = document.createElement('option');
    option.value = villain.spanishName;
    option.textContent = villain.spanishName;
    select.append(option);
  }
  const add = action('add-villain', 'Añadir villano');
  add.disabled = !editable || selected.length >= 6 || select.options.length === 0;
  add.addEventListener('click', () => {
    if (select.value === '') return;
    applyMutation(addLastOnesStandingVillain(run, select.value), handlers);
  });
  villainsGroup.append(select, add);
  container.append(villainsGroup);
}

function appendFinalScoreOptions(
  container: HTMLElement,
  run: CampaignRun,
  editable: boolean,
  handlers: ScenarioOptionsHandlers,
): void {
  const inherited = inheritedLastOnesStanding(run);
  container.append(field('inherited-villains', `Últimos en pie: ${inherited.length > 0 ? inherited.join(', ') : '—'}`));

  const group = scenarioFieldset('final-reputation-group', 'Reputación final');
  group.append(scenarioInstruction('Opcional: consulta la sección «Condiciones» y anota el número de casillas tachadas del medidor de reputación.'));
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.max = '25';
  input.step = '1';
  input.dataset.role = 'final-reputation-score';
  const proposal = finalReputationScoreProposal(run);
  input.value = proposal === undefined ? '' : String(proposal);
  input.setAttribute('aria-label', 'Puntuación de reputación final');
  input.disabled = !editable;
  input.addEventListener('change', () => {
    applyMutation(
      setFinalReputationScore(run, input.value === '' ? null : Number(input.value)),
      handlers,
    );
  });

  const clear = action('clear-final-score', 'Borrar puntuación');
  clear.disabled = !editable;
  clear.addEventListener('click', () => {
    applyMutation(setFinalReputationScore(run, null), handlers);
  });
  group.append(input, clear);
  container.append(group);
}

function appendFrontierActions(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
  readOnly: boolean,
  deps: Campaign004UiDeps,
): void {
  if (!readOnly && canResetScenario(run, key)) {
    const reset = action('reset-scenario', 'Reiniciar escenario');
    reset.dataset.scenario = key;
    reset.addEventListener('click', () => {
      const confirmed = deps.confirm(
        '¿Reiniciar el último escenario superado? Se borrarán sus datos de campaña y los de cualquier escenario posterior en curso.',
      );
      if (confirmed) void deps.transition(resetLastSuccessfulScenario(run));
    });
    container.append(reset);
  }

  const hasCurrent = CAMPAIGN_004_SCENARIO_KEYS.some((candidate) => run.scenarios[candidate]?.status === 'CURRENT');
  const firstPending = CAMPAIGN_004_SCENARIO_KEYS.find((candidate) => run.scenarios[candidate]?.status === 'PENDING');
  if (!readOnly && run.status === 'IN_PROGRESS' && !hasCurrent && firstPending === key) {
    const start = action('start-scenario', 'Empezar');
    start.dataset.scenario = key;
    start.addEventListener('click', () => {
      void deps.transition(startFirstPendingScenario(run));
    });
    container.append(start);
  }
}

export function appendCampaign004ScenarioOptions(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
  handlers: ScenarioOptionsHandlers,
  optionsDeps: Campaign004OptionsDeps = {},
): void {
  const entry = scenarioEntry(run, key);
  const editable = run.status === 'IN_PROGRESS' && entry.status === 'CURRENT';

  if (isCalculatorScenarioKey(key)) {
    appendCalculatorOptions(container, run, key, editable, handlers);
    appendCommunityServiceOptions(container, run, key, editable, handlers, optionsDeps.random);
  }
  if (key === 'scenario3') appendNightmareOptions(container, run, editable, handlers);
  if (key === 'scenario4') appendVillainOptions(container, run, editable, handlers);
  if (key === 'scenario5') appendFinalScoreOptions(container, run, editable, handlers);
}

function appendCalculatorSummary(container: HTMLElement, run: CampaignRun, key: string): void {
  const entry = scenarioEntry(run, key);
  const calculator = readReputationCalculator(entry);
  summaryText(container, `Puntos de Victoria: ${calculator.victoryPoints}`);
  const checked = (Object.entries(CONDITION_LABELS) as [ReputationConditionKey, string][])
    .filter(([condition]) => calculator[condition])
    .map(([, label]) => label);
  summaryText(
    container,
    `Condiciones de reputación: ${checked.length === 0 ? 'Ninguna' : checked.join(', ')}`,
  );
  summaryText(container, `Total de reputación: ${calculateScenarioReputation(entry)}`);
  const storedCard = entry.communityServiceCard;
  const card = typeof storedCard === 'string'
    ? catalogCardBySetNumber(COMMUNITY_SERVICE_CARDS, storedCard)
    : undefined;
  summaryText(
    container,
    `Carta de Servicio Comunitario: ${card?.spanishName ?? 'Sin carta'}`,
  );
}

export function appendCampaign004ScenarioSummary(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
): void {
  if (isCalculatorScenarioKey(key)) {
    appendCalculatorSummary(container, run, key);
    if (key === 'scenario3') {
      const stored = scenarioEntry(run, key).wakingNightmareCount;
      summaryText(
        container,
        `Pesadilla viviente: ${typeof stored === 'number' ? stored : 0}`,
      );
    }
    if (key === 'scenario4') {
      summaryText(
        container,
        `Amenaza en «La luz al final del túnel»: ${lightAtTheEndThreat(run) ?? '—'}`,
      );
      const storedVillains = scenarioEntry(run, key).lastOnesStanding;
      const villains = Array.isArray(storedVillains) ? storedVillains : [];
      summaryText(
        container,
        `Últimos en pie: ${villains.length > 0 ? villains.join(', ') : '—'}`,
      );
    }
    return;
  }

  if (key === 'scenario5') {
    const storedScore = run.scenarios.scenario5?.finalReputationScore;
    summaryText(
      container,
      `Puntuación de reputación final: ${typeof storedScore === 'number' ? storedScore : '—'}`,
    );
    const inherited = inheritedLastOnesStanding(run);
    summaryText(
      container,
      `Últimos en pie: ${inherited.length > 0 ? inherited.join(', ') : '—'}`,
    );
  }
}

export function appendCampaign004ScenarioControls(
  row: HTMLElement,
  run: CampaignRun,
  key: string,
  readOnly: boolean,
  deps: Campaign004UiDeps,
): void {
  const container = document.createElement('div');
  container.dataset.role = 'campaign004-scenario-controls';
  container.dataset.scenario = key;
  appendFrontierActions(container, run, key, readOnly, deps);
  row.append(container);
}
