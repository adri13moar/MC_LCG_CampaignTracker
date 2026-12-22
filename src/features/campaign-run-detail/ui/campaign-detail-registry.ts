import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { withRetry } from '../../run-lifecycle/data/run-repository';
import { changeStatus } from '../../run-lifecycle/domain/lifecycle';
import type { ProgressError, ScenarioResultValue } from '../domain/scenario-progress';
import { recordCampaignScenarioResult } from '../domain/scenario-progress';
import {
  appendPlayerControls,
  appendReversionControls,
  appendScenarioControls,
  appendScenarioOptions,
  appendScenarioSummary,
} from '../../campaign-001/ui/decision-controls';
import { reevaluateBasicUpgradeTier } from '../../campaign-001/domain/upgrades';
import {
  appendScenarioRewards as appendCampaign001ScenarioRewards,
  appendScenarioRewardsSummary as appendCampaign001ScenarioRewardsSummary,
} from '../../campaign-001/ui/scenario-rewards';
import { getScenarioRewards } from '../../campaign-001/data/scenario-rewards';
import { createCampaign002Section } from '../../campaign-002/ui/campaign-002-section';
import { normalizeCampaign002Run } from '../../campaign-002/domain/run-fields';
import { createCampaign003Section } from '../../campaign-003/ui/campaign-003-section';
import { applyReputationTransition } from '../../campaign-004/domain/reputation';
import type {
  Campaign004MutationResult,
  ReputationMilestoneEvent,
} from '../../campaign-004/domain/reputation';
import { retryCampaign004Scenario } from '../../campaign-004/domain/frontier';
import type { Campaign004FrontierResult } from '../../campaign-004/domain/frontier';
import { storeFinalReputationScoreProposal } from '../../campaign-004/domain/scenario-assets';
import { createCampaign004ReputationSection } from '../../campaign-004/ui/campaign-004-reputation';
import { campaign004ErrorMessage } from '../../campaign-004/ui/campaign-004-messages';
import { createCampaign005Section } from '../../campaign-005/ui/campaign-005-section';
import { createCampaign006Section } from '../../campaign-006/ui/campaign-006-section';
import { applyCampaign007Outcome, clearCampaign007Result, scenario5ResultOptions } from '../../campaign-007/domain/outcome';
import { assignMissionForScenario } from '../../campaign-007/domain/missions';
import { CAMPAIGN_007_SCENARIOS } from '../../campaign-007/data/catalogs';
import { createCampaign007Section } from '../../campaign-007/ui/campaign-007-section';
import { createCampaign008Section } from '../../campaign-008/ui/campaign-008-section';
import { reopenCampaign010Run } from '../../campaign-010/domain/kingpin';
import { createCampaign010Section } from '../../campaign-010/ui/campaign-010-section';
import type { ActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';
import { isActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';

export interface CampaignDetailContext {
  repository: RunRepository;
  save(next: CampaignRun, events?: readonly ReputationMilestoneEvent[]): Promise<boolean>;
  getCurrentRun(): CampaignRun | undefined;
  notify(message: string): void;
  reportProgressError(error: ProgressError): void;
  confirm(message: string): boolean;
  today: string;
  random: () => number;
}

export interface ScenarioOptionsHandlers {
  /** Replaces the modal draft run and re-renders the scenario option body. */
  apply(nextRun: CampaignRun): void;
  /** Shows a validation message inside the modal without closing or saving. */
  notify(message: string): void;
}

export interface CampaignDetailSection {
  element?: HTMLElement;
  render?(run: CampaignRun, readOnly: boolean): void;
  appendPlayerControls?(
    entry: HTMLElement,
    run: CampaignRun,
    player: PlayerData,
    readOnly: boolean,
  ): void;
  appendScenarioControls?(
    row: HTMLElement,
    run: CampaignRun,
    scenarioKey: string,
    readOnly: boolean,
  ): void;
  appendScenarioOptions?(
    container: HTMLElement,
    run: CampaignRun,
    scenarioKey: string,
    handlers: ScenarioOptionsHandlers,
  ): void;
  appendScenarioSummary?(container: HTMLElement, run: CampaignRun, scenarioKey: string): void;
  appendScenarioRewards?(
    container: HTMLElement,
    run: CampaignRun,
    scenarioKey: string,
    handlers: ScenarioOptionsHandlers,
  ): void;
  hasScenarioRewards?(run: CampaignRun, scenarioKey: string): boolean;
  appendScenarioRewardsSummary?(
    container: HTMLElement,
    run: CampaignRun,
    scenarioKey: string,
  ): void;
  validateScenarioSuccess?(run: CampaignRun, scenarioKey: string): string | undefined;
  isSuccessBlocked?(run: CampaignRun, scenarioKey: string): string | undefined;
  showMilestones?(events: readonly ReputationMilestoneEvent[]): void;
  dispose(): void;
}

export interface CampaignDetailExtension {
  createSection(context: CampaignDetailContext): CampaignDetailSection;
  prepareSave?(run: CampaignRun): CampaignRun;
  scenarioResultGuard?(
    run: CampaignRun,
    scenarioKey: string,
    result: ScenarioResultValue,
  ): string | undefined;
  scenarioResultOptions?(
    run: CampaignRun,
    scenarioKey: string,
  ): readonly ScenarioResultValue[] | undefined;
  submitScenarioResult?(
    run: CampaignRun,
    scenarioKey: string,
    result: ScenarioResultValue,
    context: CampaignDetailContext,
  ): Promise<void>;
  retryScenario?(
    run: CampaignRun,
    scenarioKey: string,
    context: CampaignDetailContext,
  ): Promise<void>;
  reopenRun?(run: CampaignRun, context: CampaignDetailContext): Promise<void>;
  includeScenarioList?: boolean;
  allowsTerminalNotesEdit?: boolean;
  expertHpEditing: 'success-dialog' | 'inline';
}

const SCENARIO_5_GUARD_MESSAGE =
  'El resultado del escenario 5 depende del resultado de la misión «Proteger al Profesor».';

/** The scenario number of the single CURRENT scenario, if the run has one. */
function currentCampaign007ScenarioNumber(run: CampaignRun): number | undefined {
  return CAMPAIGN_007_SCENARIOS.find(
    (scenario) => run.scenarios[scenario.key]?.status === 'CURRENT',
  )?.scenarioNumber;
}

const CAMPAIGN_001_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const apply = (next: CampaignRun): Promise<boolean> =>
      context.save(reevaluateBasicUpgradeTier(next));
    const handlers = {
      apply,
      notify: context.notify,
    };
    return {
      dispose() {},
      appendPlayerControls(entry, run, player, readOnly) {
        appendPlayerControls(entry, run, player, readOnly, handlers);
      },
      appendScenarioControls(row, run, scenarioKey, readOnly) {
        appendScenarioControls(row, run, scenarioKey, readOnly, handlers);
        appendReversionControls(row, run, scenarioKey, handlers);
      },
      appendScenarioOptions(container, run, scenarioKey, scenarioHandlers) {
        appendScenarioOptions(container, run, scenarioKey, scenarioHandlers);
      },
      appendScenarioSummary(container, run, scenarioKey) {
        appendScenarioSummary(container, run, scenarioKey);
      },
      appendScenarioRewards(container, run, scenarioKey, scenarioHandlers) {
        appendCampaign001ScenarioRewards(container, run, scenarioKey, scenarioHandlers);
      },
      hasScenarioRewards(run, scenarioKey) {
        return getScenarioRewards(run, scenarioKey).length > 0;
      },
      appendScenarioRewardsSummary(container, run, scenarioKey) {
        appendCampaign001ScenarioRewardsSummary(container, run, scenarioKey);
      },
    };
  },
  async submitScenarioResult(run, scenarioKey, result, context) {
    const outcome = recordCampaignScenarioResult(run, scenarioKey, result, context.today);
    if (!outcome.ok) {
      context.reportProgressError(outcome.error);
      return;
    }
    await context.save(reevaluateBasicUpgradeTier(outcome.run));
  },
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_002_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign002Section({
      save: (next) => context.save(next),
      confirm: context.confirm,
      notify: context.notify,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      appendPlayerControls: (entry, run, player, readOnly) =>
        section.appendPlayerControls(entry, run, player, readOnly),
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      appendScenarioOptions: (container, run, key, handlers) =>
        section.appendScenarioOptions(container, run, key, handlers),
      appendScenarioSummary: (container, run, key) =>
        section.appendScenarioSummary(container, run, key),
      validateScenarioSuccess: (run, key) => section.validateScenarioSuccess(run, key),
      dispose: () => section.dispose(),
    };
  },
  prepareSave: normalizeCampaign002Run,
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_003_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign003Section({
      save: (next) => context.save(next),
      confirm: context.confirm,
      notify: context.notify,
    });
    return {
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      appendScenarioOptions: (container, run, key, handlers) =>
        section.appendScenarioOptions(container, run, key, handlers),
      appendScenarioSummary: (container, run, key) =>
        section.appendScenarioSummary(container, run, key),
      dispose: () => section.dispose(),
    };
  },
  allowsTerminalNotesEdit: true,
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_004_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const apply = async (
      operation: (run: CampaignRun) => Campaign004MutationResult,
    ): Promise<boolean> => {
      const run = context.getCurrentRun();
      if (run === undefined) return false;
      const outcome = operation(run);
      if (!outcome.ok) {
        context.notify(campaign004ErrorMessage(outcome.error));
        return false;
      }
      const transition = applyReputationTransition(run, outcome.run);
      return context.save(transition.run, transition.events);
    };
    const transition = async (result: Campaign004FrontierResult): Promise<boolean> => {
      if (!result.ok) {
        context.notify(campaign004ErrorMessage(result.error));
        return false;
      }
      return context.save(result.run, result.events);
    };
    const section = createCampaign004ReputationSection({
      apply,
      transition,
      confirm: context.confirm,
      random: context.random,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      appendScenarioOptions: (container, run, key, handlers) =>
        section.appendScenarioOptions(container, run, key, handlers),
      appendScenarioSummary: (container, run, key) =>
        section.appendScenarioSummary(container, run, key),
      showMilestones: (events) => section.showMilestones(events),
      dispose: () => section.dispose(),
    };
  },
  async submitScenarioResult(run, scenarioKey, result, context) {
    const prepared =
      scenarioKey === 'scenario5' && result === 'SUCCESSFUL'
        ? storeFinalReputationScoreProposal(run)
        : run;
    const outcome = recordCampaignScenarioResult(prepared, scenarioKey, result, context.today);
    if (!outcome.ok) {
      context.reportProgressError(outcome.error);
      return;
    }
    const transition = applyReputationTransition(run, outcome.run);
    await context.save(transition.run, transition.events);
  },
  async retryScenario(run, scenarioKey, context) {
    const result = retryCampaign004Scenario(run, scenarioKey);
    if (!result.ok) {
      context.notify(campaign004ErrorMessage(result.error));
      return;
    }
    await context.save(result.run, result.events);
  },
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_005_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign005Section({
      save: (next) => context.save(next),
      notify: context.notify,
      random: context.random,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      appendPlayerControls: (entry, run, player, readOnly) =>
        section.appendPlayerControls(entry, run, player, readOnly),
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      appendScenarioOptions: (container, run, key, handlers) =>
        section.appendScenarioOptions(container, run, key, handlers),
      appendScenarioSummary: (container, run, key) =>
        section.appendScenarioSummary(container, run, key),
      isSuccessBlocked: (run, key) => section.isSuccessBlocked(run, key),
      dispose: () => section.dispose(),
    };
  },
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_006_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign006Section({
      save: (next) => context.save(next),
      notify: context.notify,
      confirm: context.confirm,
      random: context.random,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      isSuccessBlocked: (run, key) => section.isSuccessBlocked(run, key),
      dispose: () => section.dispose(),
    };
  },
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_007_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign007Section({
      save: (next) => context.save(next),
      notify: context.notify,
      confirm: context.confirm,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      dispose: () => section.dispose(),
    };
  },
  scenarioResultGuard(run, scenarioKey, result) {
    if (scenarioKey !== 'scenario5') return undefined;
    return scenario5ResultOptions(run).includes(result)
      ? undefined
      : SCENARIO_5_GUARD_MESSAGE;
  },
  scenarioResultOptions(run, scenarioKey) {
    return scenarioKey === 'scenario5' ? scenario5ResultOptions(run) : undefined;
  },
  async submitScenarioResult(run, scenarioKey, result, context) {
    const outcome = recordCampaignScenarioResult(run, scenarioKey, result, context.today);
    if (!outcome.ok) {
      context.reportProgressError(outcome.error);
      return;
    }
    let next = applyCampaign007Outcome(outcome.run, scenarioKey, result, context.today);
    const nextScenarioNumber = currentCampaign007ScenarioNumber(next);
    if (nextScenarioNumber !== undefined) {
      const assigned = assignMissionForScenario(next, nextScenarioNumber);
      if (assigned.ok) next = assigned.run;
    }
    await context.save(next);
  },
  async reopenRun(run, context) {
    const reopened = await withRetry(() =>
      changeStatus(context.repository, run, 'IN_PROGRESS', context.today),
    );
    await withRetry(() => context.repository.put(clearCampaign007Result(reopened)));
  },
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_008_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign008Section({
      save: (next) => context.save(next),
      notify: context.notify,
      confirm: context.confirm,
      random: context.random,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      appendScenarioControls: (row, run, key, readOnly) =>
        section.appendScenarioControls(row, run, key, readOnly),
      appendScenarioOptions: (container, run, key, handlers) =>
        section.appendScenarioOptions(container, run, key, handlers),
      appendScenarioSummary: (container, run, key) =>
        section.appendScenarioSummary(container, run, key),
      validateScenarioSuccess: (run, key) => section.validateScenarioSuccess(run, key),
      dispose: () => section.dispose(),
    };
  },
  expertHpEditing: 'success-dialog',
};

const CAMPAIGN_010_EXTENSION: CampaignDetailExtension = {
  createSection(context) {
    const section = createCampaign010Section({
      save: (next) => context.save(next),
      notify: context.notify,
      today: context.today,
      random: context.random,
    });
    return {
      element: section.element,
      render: (run, readOnly) => section.render(run, readOnly),
      dispose: () => section.dispose(),
    };
  },
  includeScenarioList: false,
  expertHpEditing: 'inline',
  async reopenRun(run, context) {
    const reopened = reopenCampaign010Run(run);
    await withRetry(() => context.repository.put(reopened));
  },
};

const CAMPAIGN_DETAIL_EXTENSIONS: Readonly<Record<ActiveCampaignId, CampaignDetailExtension>> = {
  '001': CAMPAIGN_001_EXTENSION,
  '002': CAMPAIGN_002_EXTENSION,
  '003': CAMPAIGN_003_EXTENSION,
  '004': CAMPAIGN_004_EXTENSION,
  '005': CAMPAIGN_005_EXTENSION,
  '006': CAMPAIGN_006_EXTENSION,
  '007': CAMPAIGN_007_EXTENSION,
  '008': CAMPAIGN_008_EXTENSION,
  '010': CAMPAIGN_010_EXTENSION,
};

export function getCampaignDetailExtension(
  campaignId: string,
): CampaignDetailExtension | undefined {
  return isActiveCampaignId(campaignId)
    ? CAMPAIGN_DETAIL_EXTENSIONS[campaignId]
    : undefined;
}
