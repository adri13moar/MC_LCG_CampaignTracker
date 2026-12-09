import type { CampaignRun, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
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
import { SINISTER_ASSAULT_VILLAINS } from '../data/catalogs';

export interface Campaign004UiDeps {
  apply(
    operation: (run: CampaignRun) => Campaign004MutationResult,
  ): Promise<boolean>;
  transition(result: Campaign004FrontierResult): Promise<boolean>;
  confirm(message: string): boolean;
}

const CONDITION_LABELS: Readonly<Record<ReputationConditionKey, string>> = {
  noMinionsInPlay: 'No hay Esbirros en juego',
  noSideSchemesInPlay: 'No hay Planes secundarios en juego',
  noMainSchemeThreat: 'No hay Amenaza sobre el Plan principal',
  under18AccelerationTokens: 'Hay menos de 18 fichas de Aceleración en juego',
  noHeroDefeated: 'Ningún Superhéroe ha sido derrotado',
};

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

function scenarioEntry(run: CampaignRun, key: string): ScenarioEntry {
  return run.scenarios[key] ?? { status: 'PENDING' };
}

function appendCalculator(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
  editable: boolean,
  deps: Campaign004UiDeps,
): void {
  const calculator = readReputationCalculator(scenarioEntry(run, key));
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
    void deps.apply((current) => setVictoryPoints(current, key, Number(victory.value)));
  });
  victoryLabel.append(victory);
  container.append(victoryLabel);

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
      void deps.apply((current) => setReputationCondition(current, key, condition, checkbox.checked));
    });
    label.append(checkbox, document.createTextNode(labelText));
    container.append(label);
  }
  container.append(field('scenario-reputation-total', `Total de reputación: ${calculateScenarioReputation(scenarioEntry(run, key))}`));
}

function appendCommunityService(
  container: HTMLElement,
  run: CampaignRun,
  key: string,
  editable: boolean,
  deps: Campaign004UiDeps,
): void {
  const available = availableCommunityServiceCards(run, key);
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
    void deps.apply((current) => selectCommunityServiceCard(current, key, select.value || undefined));
  });
  label.append(select);
  container.append(label);

  const random = action('community-random', 'Aleatorio');
  random.dataset.scenario = key;
  random.disabled = !editable || available.length === 0;
  random.addEventListener('click', () => {
    void deps.apply((current) => selectRandomCommunityServiceCard(current, key));
  });
  container.append(random);
}

function appendNightmare(
  container: HTMLElement,
  run: CampaignRun,
  editable: boolean,
  deps: Campaign004UiDeps,
): void {
  const stored = scenarioEntry(run, 'scenario3').wakingNightmareCount;
  const count = typeof stored === 'number' ? stored : 0;
  const label = document.createElement('label');
  label.textContent = 'Pesadilla despierta';
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.dataset.role = 'waking-nightmare';
  input.value = String(count);
  input.disabled = !editable;
  input.addEventListener('change', () => {
    void deps.apply((current) => setWakingNightmareCount(current, Number(input.value)));
  });
  label.append(input);
  container.append(label);

  const decrement = action('nightmare-decrement', '−');
  decrement.disabled = !editable || count === 0;
  decrement.addEventListener('click', () => {
    void deps.apply((current) => setWakingNightmareCount(current, count - 1));
  });
  const increment = action('nightmare-increment', '+');
  increment.disabled = !editable;
  increment.addEventListener('click', () => {
    void deps.apply((current) => setWakingNightmareCount(current, count + 1));
  });
  container.append(decrement, increment);
}

function appendVillains(
  container: HTMLElement,
  run: CampaignRun,
  editable: boolean,
  deps: Campaign004UiDeps,
): void {
  container.append(field('light-at-end-threat', `Amenaza en "Light at the End": ${lightAtTheEndThreat(run) ?? '—'}`));
  const stored = scenarioEntry(run, 'scenario4').lastOnesStanding;
  const selected = Array.isArray(stored) ? stored : [];
  const heading = document.createElement('h4');
  heading.textContent = 'Últimos en pie';
  container.append(heading);

  const list = document.createElement('ul');
  list.dataset.role = 'last-ones-standing';
  for (const villainName of selected) {
    const item = document.createElement('li');
    item.textContent = villainName;
    const remove = action('remove-villain', `Quitar ${villainName}`);
    remove.dataset.villain = villainName;
    remove.disabled = !editable;
    remove.addEventListener('click', () => {
      void deps.apply((current) => removeLastOnesStandingVillain(current, villainName));
    });
    item.append(remove);
    list.append(item);
  }
  container.append(list);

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
    void deps.apply((current) => addLastOnesStandingVillain(current, select.value));
  });
  container.append(select, add);
}

function appendFinalScore(
  container: HTMLElement,
  run: CampaignRun,
  editable: boolean,
  deps: Campaign004UiDeps,
): void {
  const inherited = inheritedLastOnesStanding(run);
  container.append(field('inherited-villains', `Últimos en pie: ${inherited.length > 0 ? inherited.join(', ') : '—'}`));

  const label = document.createElement('label');
  label.textContent = 'Puntuación de reputación final';
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.max = '25';
  input.step = '1';
  input.dataset.role = 'final-reputation-score';
  const proposal = finalReputationScoreProposal(run);
  input.value = proposal === undefined ? '' : String(proposal);
  input.disabled = !editable;
  input.addEventListener('change', () => {
    void deps.apply((current) => setFinalReputationScore(current, input.value === '' ? null : Number(input.value)));
  });
  label.append(input);
  container.append(label);

  const clear = action('clear-final-score', 'Borrar puntuación');
  clear.disabled = !editable;
  clear.addEventListener('click', () => {
    void deps.apply((current) => setFinalReputationScore(current, null));
  });
  container.append(clear);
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
  const entry = scenarioEntry(run, key);
  const editable = !readOnly && run.status === 'IN_PROGRESS' && entry.status === 'CURRENT';

  if (['scenario1', 'scenario2', 'scenario3', 'scenario4'].includes(key)) {
    appendCalculator(container, run, key, editable, deps);
    appendCommunityService(container, run, key, editable, deps);
  }
  if (key === 'scenario3') appendNightmare(container, run, editable, deps);
  if (key === 'scenario4') appendVillains(container, run, editable, deps);
  if (key === 'scenario5') appendFinalScore(container, run, editable, deps);
  appendFrontierActions(container, run, key, readOnly, deps);
  row.append(container);
}
