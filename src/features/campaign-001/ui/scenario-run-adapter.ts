/**
 * Campaign 001 scenario run binding adapter. Handlers wrap the existing
 * campaign-001 domain mutations and read-only resolvers; they never persist
 * and never mutate their input run.
 */
import { getHeroByHeroeId } from '../../campaign-run-detail/data/hero-catalog';
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type {
  BindingMutationResult,
  BindingOptionGroup,
  BindingOptionView,
  CheckboxBindingHandler,
  CounterBindingHandler,
  DerivedValueBindingHandler,
  PerPlayerTotalBindingHandler,
  PlayerChoiceBindingHandler,
  PlayerPickerBindingHandler,
  RecordedBindingHandler,
  ResolvedSummaryLine,
  ScenarioRunBindingAdapter,
  ScenarioRunBindingHandler,
} from '../../scenario-run-flow/domain/presentation-types';
import {
  BASIC_UPGRADES,
  EXPERIMENTAL_WEAPONS,
  RESCUED_ALLIES,
  TECH_UPGRADES,
  getCatalogOption,
  type CatalogOption,
} from '../data/catalogs';
import { CAMPAIGN_001_SCENARIO_RUN_PRESENTATION } from '../data/scenario-run-presentation';
import { addRescuedAlly, removeRescuedAlly, type AllyResult } from '../domain/allies';
import {
  readScenarioData,
  updateScenarioData,
  type ScenarioDataResult,
} from '../domain/scenario-data';
import { signatureAllyRemovalOptions } from '../domain/signature-ally';
import {
  rewardUpgradeEligiblePlayers,
  selectRewardUpgrade,
  type DraftKind,
} from '../domain/upgrades';

const DELAY_COUNTER_LABEL = 'contadores de Demora';
const HYDRA_PRISON_LABEL = 'Cárcel de Hydra derrotada';
const REMOVED_ALLIES_GROUP_ID = 'removed-allies';
const REMOVED_ALLIES_LABEL = 'Aliados eliminados de la campaña';

function scenarioDataResult(result: ScenarioDataResult): BindingMutationResult {
  return result.ok ? { ok: true, run: result.run } : { ok: false, reason: result.reason };
}

function allyResult(result: AllyResult): BindingMutationResult {
  return result.ok ? { ok: true, run: result.run } : { ok: false, reason: result.reason };
}

function delayCountersBase(run: CampaignRun): number {
  return readScenarioData(run.scenarios.scenario2).delayCountersOnMainScheme;
}

type PlayerListField = 'playersEndedInHeroMode' | 'playersEngagedWithEnemy';

function createPlayerCheckboxHandler(
  field: PlayerListField,
  promoteBasicTier: boolean,
): CheckboxBindingHandler {
  return {
    kind: 'checkbox',
    getOptions(run: CampaignRun, scenarioKey: string): readonly BindingOptionView[] {
      const data = readScenarioData(run.scenarios[scenarioKey]);
      const selectedPlayers = new Set(data[field]);
      return run.players.map((player) => ({
        id: String(player.playerNumber),
        label: player.heroeName,
        selected: selectedPlayers.has(player.playerNumber),
        disabled: false,
      }));
    },
    setSelected(
      run: CampaignRun,
      scenarioKey: string,
      optionId: string,
      selected: boolean,
    ): BindingMutationResult {
      const playerNumber = Number(optionId);
      const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
      if (player === undefined) {
        return { ok: false, reason: 'UNKNOWN_OPTION' };
      }

      const current = readScenarioData(run.scenarios[scenarioKey])[field];
      const next = selected
        ? current.includes(playerNumber)
          ? [...current]
          : [...current, playerNumber]
        : current.filter((candidate) => candidate !== playerNumber);
      const patch =
        field === 'playersEndedInHeroMode'
          ? { playersEndedInHeroMode: next }
          : { playersEngagedWithEnemy: next };
      const result = updateScenarioData(run, scenarioKey, patch);
      if (!result.ok) {
        return { ok: false, reason: result.reason };
      }
      if (!promoteBasicTier || scenarioKey !== 'scenario4') {
        return { ok: true, run: result.run };
      }

      const updatedData = readScenarioData(result.run.scenarios[scenarioKey]);
      const endedInHeroMode = new Set(updatedData.playersEndedInHeroMode);
      const players = result.run.players.map((candidate): PlayerData => {
        const upgrade = candidate.basicUpgrade;
        if (upgrade === undefined) {
          return candidate;
        }
        const tier =
          updatedData.hydraPrisonDefeated && endedInHeroMode.has(candidate.playerNumber)
            ? 'IMPROVED'
            : 'BASIC';
        if (upgrade.tier === tier) {
          return candidate;
        }
        return { ...candidate, basicUpgrade: { ...upgrade, tier } };
      });
      return { ok: true, run: { ...result.run, players } };
    },
  };
}

interface PlayerChoiceConfig {
  readonly label: string;
  readonly draftKind: DraftKind;
  readonly catalog: readonly CatalogOption<string>[];
  readonly getAssigned: (player: PlayerData) => string | undefined;
}

function createPlayerChoiceHandler(config: PlayerChoiceConfig): PlayerChoiceBindingHandler {
  return {
    kind: 'playerChoice',
    label: config.label,
    getEligiblePlayers(run: CampaignRun): readonly number[] {
      return rewardUpgradeEligiblePlayers(run);
    },
    getValue(run: CampaignRun, playerNumber: number): string | undefined {
      const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
      return player === undefined ? undefined : config.getAssigned(player);
    },
    getOptions(run: CampaignRun, playerNumber: number): readonly BindingOptionView[] {
      const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
      const current = player === undefined ? undefined : config.getAssigned(player);
      return config.catalog
        .filter(
          (option) =>
            !run.players.some(
              (candidate) =>
                candidate.playerNumber !== playerNumber &&
                config.getAssigned(candidate) === option.key,
            ),
        )
        .map((option) => ({
          id: option.key,
          label: option.spanishName,
          selected: current === option.key,
          disabled: false,
        }));
    },
    setValue(
      run: CampaignRun,
      playerNumber: number,
      value: string | undefined,
    ): BindingMutationResult {
      if (value !== undefined) {
        if (getCatalogOption(config.catalog, value) === undefined) {
          return { ok: false, reason: 'UNKNOWN_OPTION' };
        }
        const takenByOther = run.players.some(
          (candidate) =>
            candidate.playerNumber !== playerNumber &&
            config.getAssigned(candidate) === value,
        );
        if (takenByOther) {
          return { ok: false, reason: 'OPTION_UNAVAILABLE' };
        }
      }
      const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
      if (player === undefined) {
        return { ok: false, reason: 'UNKNOWN_PLAYER' };
      }
      return { ok: true, run: selectRewardUpgrade(run, config.draftKind, playerNumber, value) };
    },
  };
}

function createRecordedHandler(id: string): RecordedBindingHandler {
  return {
    kind: 'recorded',
    resolve: (): ResolvedSummaryLine => ({ id }),
  };
}

export function createCampaign001ScenarioRunAdapter(): ScenarioRunBindingAdapter {
  const delayCounters: CounterBindingHandler = {
    kind: 'counter',
    getValue(run: CampaignRun, scenarioKey: string): number {
      return readScenarioData(run.scenarios[scenarioKey]).delayCountersOnMainScheme;
    },
    setValue(run: CampaignRun, scenarioKey: string, value: number): BindingMutationResult {
      return scenarioDataResult(
        updateScenarioData(run, scenarioKey, { delayCountersOnMainScheme: value }),
      );
    },
  };

  const experimentalWeapons: CheckboxBindingHandler = {
    kind: 'checkbox',
    getOptions(run: CampaignRun, scenarioKey: string): readonly BindingOptionView[] {
      const selectedWeapons = new Set(
        readScenarioData(run.scenarios[scenarioKey]).experimentalWeaponsAdded,
      );
      return EXPERIMENTAL_WEAPONS.map((option) => ({
        id: option.key,
        label: option.spanishName,
        selected: selectedWeapons.has(option.key),
        disabled: false,
      }));
    },
    setSelected(
      run: CampaignRun,
      scenarioKey: string,
      optionId: string,
      selected: boolean,
    ): BindingMutationResult {
      const option = getCatalogOption(EXPERIMENTAL_WEAPONS, optionId);
      if (option === undefined) {
        return { ok: false, reason: 'UNKNOWN_OPTION' };
      }
      const current = readScenarioData(run.scenarios[scenarioKey]).experimentalWeaponsAdded;
      const next = selected
        ? current.includes(option.key)
          ? [...current]
          : [...current, option.key]
        : current.filter((candidate) => candidate !== option.key);
      return scenarioDataResult(
        updateScenarioData(run, scenarioKey, { experimentalWeaponsAdded: next }),
      );
    },
  };

  const hydraPrison: CheckboxBindingHandler = {
    kind: 'checkbox',
    getOptions(run: CampaignRun, scenarioKey: string): readonly BindingOptionView[] {
      const defeated = readScenarioData(run.scenarios[scenarioKey]).hydraPrisonDefeated;
      return [
        {
          id: 'hydra-prison',
          label: HYDRA_PRISON_LABEL,
          selected: defeated,
          disabled: defeated,
        },
      ];
    },
    setSelected(
      run: CampaignRun,
      scenarioKey: string,
      optionId: string,
      selected: boolean,
    ): BindingMutationResult {
      if (optionId !== 'hydra-prison') {
        return { ok: false, reason: 'UNKNOWN_OPTION' };
      }
      return scenarioDataResult(
        updateScenarioData(run, scenarioKey, { hydraPrisonDefeated: selected }),
      );
    },
  };

  const rescuedAllies: PlayerPickerBindingHandler = {
    kind: 'playerPicker',
    getGroups(run: CampaignRun): readonly BindingOptionGroup[] {
      return run.players.map((player) => {
        const held = new Set(player.rescuedAlly ?? []);
        const heldByOthers = new Set(
          run.players
            .filter((candidate) => candidate.playerNumber !== player.playerNumber)
            .flatMap((candidate) => candidate.rescuedAlly ?? []),
        );
        return {
          id: String(player.playerNumber),
          label: player.heroeName,
          options: RESCUED_ALLIES.map((option) => ({
            id: option.key,
            label: option.spanishName,
            selected: held.has(option.key),
            disabled: heldByOthers.has(option.key),
          })),
        };
      });
    },
    setSelected(
      run: CampaignRun,
      _scenarioKey: string,
      groupId: string,
      optionId: string,
      selected: boolean,
    ): BindingMutationResult {
      const option = getCatalogOption(RESCUED_ALLIES, optionId);
      if (option === undefined) {
        return { ok: false, reason: 'UNKNOWN_ALLY' };
      }
      const playerNumber = Number(groupId);
      const result = selected
        ? addRescuedAlly(run, playerNumber, option.key)
        : removeRescuedAlly(run, playerNumber, option.key);
      return allyResult(result);
    },
    getCount(run: CampaignRun, scenarioKey: string): number {
      return readScenarioData(run.scenarios[scenarioKey]).rescuedAlliesCount;
    },
    setCount(run: CampaignRun, scenarioKey: string, value: number): BindingMutationResult {
      return scenarioDataResult(
        updateScenarioData(run, scenarioKey, { rescuedAlliesCount: value }),
      );
    },
  };

  const removedAllies: PlayerPickerBindingHandler = {
    kind: 'playerPicker',
    getGroups(run: CampaignRun, scenarioKey: string): readonly BindingOptionGroup[] {
      const data = readScenarioData(run.scenarios[scenarioKey]);
      const stored = new Set(data.alliesRemovedFromCampaign);
      const ids = [...signatureAllyRemovalOptions(run, getHeroByHeroeId)];
      for (const ally of data.alliesRemovedFromCampaign) {
        if (!ids.includes(ally)) {
          ids.push(ally);
        }
      }
      return [
        {
          id: REMOVED_ALLIES_GROUP_ID,
          label: REMOVED_ALLIES_LABEL,
          options: ids.map((id) => ({
            id,
            label: id,
            selected: stored.has(id),
            disabled: data.hydraPrisonDefeated,
          })),
        },
      ];
    },
    setSelected(
      run: CampaignRun,
      scenarioKey: string,
      groupId: string,
      optionId: string,
      selected: boolean,
    ): BindingMutationResult {
      if (groupId !== REMOVED_ALLIES_GROUP_ID) {
        return { ok: false, reason: 'UNKNOWN_OPTION' };
      }
      const current = readScenarioData(run.scenarios[scenarioKey]).alliesRemovedFromCampaign;
      const next = selected
        ? current.includes(optionId)
          ? [...current]
          : [...current, optionId]
        : current.filter((candidate) => candidate !== optionId);
      return scenarioDataResult(
        updateScenarioData(run, scenarioKey, { alliesRemovedFromCampaign: next }),
      );
    },
  };

  const techUpgrade = createPlayerChoiceHandler({
    label: 'Mejora de Tecnología',
    draftKind: 'TECH',
    catalog: TECH_UPGRADES,
    getAssigned: (player) => player.techUpgrade,
  });

  const basicUpgrade = createPlayerChoiceHandler({
    label: 'Mejora básica',
    draftKind: 'BASIC',
    catalog: BASIC_UPGRADES,
    getAssigned: (player) => player.basicUpgrade?.type,
  });

  const delayCountersPerPlayer: PerPlayerTotalBindingHandler = {
    kind: 'perPlayerTotal',
    resolve(run: CampaignRun) {
      const perPlayer = delayCountersBase(run);
      return {
        perPlayer,
        total: perPlayer * run.playerCount,
        sourceLabel: DELAY_COUNTER_LABEL,
      };
    },
  };

  const delayCountersDerived: DerivedValueBindingHandler = {
    kind: 'derivedValue',
    resolve(run: CampaignRun) {
      return { label: DELAY_COUNTER_LABEL, value: delayCountersBase(run) };
    },
  };

  const bindings: Readonly<Record<string, ScenarioRunBindingHandler>> = {
    'delay-counters': delayCounters,
    'experimental-weapons': experimentalWeapons,
    'hydra-prison': hydraPrison,
    'hero-mode': createPlayerCheckboxHandler('playersEndedInHeroMode', true),
    'engaged-players': createPlayerCheckboxHandler('playersEngagedWithEnemy', false),
    'rescued-allies': rescuedAllies,
    'removed-allies': removedAllies,
    'tech-upgrade': techUpgrade,
    'basic-upgrade': basicUpgrade,
    'delay-counters-per-player': delayCountersPerPlayer,
    'delay-counters-derived': delayCountersDerived,
    'engaged-players-summary': createRecordedHandler('engaged-players-summary'),
    'campaign-victory-summary': createRecordedHandler('campaign-victory-summary'),
  };

  return {
    bindings,
    hasElections(scenarioKey: string): boolean {
      return scenarioKey === 'scenario1' || scenarioKey === 'scenario2';
    },
    resolveSummaryLines(
      run: CampaignRun,
      scenarioKey: string,
      difficulty: 'NORMAL' | 'EXPERT',
    ): readonly ResolvedSummaryLine[] {
      const scenarioNumber =
        CAMPAIGN_001_SCENARIO_RUN_PRESENTATION.scenarioNumbers[scenarioKey];
      if (scenarioNumber === undefined) {
        return [];
      }
      const authored =
        CAMPAIGN_001_SCENARIO_RUN_PRESENTATION.summaries?.[scenarioNumber] ?? [];
      return authored.map((line): ResolvedSummaryLine => {
        const handler = bindings[line.binding.id];
        if (handler?.kind === 'derivedValue') {
          const resolved = handler.resolve(run);
          return { id: line.id, label: resolved.label, value: resolved.value };
        }
        if (handler?.kind === 'recorded') {
          handler.resolve(run, scenarioKey, difficulty);
          return { id: line.id };
        }
        return { id: line.id };
      });
    },
  };
}
