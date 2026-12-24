import { isActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';
import type { Difficulty } from '../../run-lifecycle/domain/campaign-run';
import {
  CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
  CAMPAIGN_001_SCENARIO_RUN_PRESENTATION,
} from '../../campaign-001/data/scenario-run-presentation';
import { createCampaign001ScenarioRunAdapter } from '../../campaign-001/ui/scenario-run-adapter';
import type {
  ActiveDifficulty,
  PresentationAccessError,
  PresentationAccessErrorCode,
  PresentationLayer,
  PresentationSummaryLine,
  PresentationValidationIssue,
  ScenarioInstructions,
  ScenarioRunBindingAdapter,
} from '../domain/presentation-types';
import { validatePresentation } from '../domain/presentation-validation';

export type ScenarioRunRegistration =
  | { readonly status: 'placeholder' }
  | { readonly status: 'registered'; readonly layer: PresentationLayer };

export type ScenarioRunRegistry = Readonly<Record<string, ScenarioRunRegistration>>;

export interface ScenarioRunReady {
  readonly status: 'ready';
  readonly scenarioNumber: number;
  readonly entries: ScenarioInstructions;
  readonly summaries: readonly PresentationSummaryLine[];
  readonly adapter: ScenarioRunBindingAdapter;
  readonly difficulty: ActiveDifficulty;
}

export type ScenarioRunResolution =
  | { readonly status: 'not-migrated' }
  | ScenarioRunReady
  | { readonly status: 'error'; readonly error: PresentationAccessError };

const CAMPAIGN_001_ADAPTER = createCampaign001ScenarioRunAdapter();

export const SCENARIO_RUN_REGISTRY: ScenarioRunRegistry = {
  '009': { status: 'placeholder' },
  '102': { status: 'placeholder' },
  '001': {
    status: 'registered',
    layer: {
      campaignId: '001',
      source: CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
      presentation: CAMPAIGN_001_SCENARIO_RUN_PRESENTATION,
      adapter: CAMPAIGN_001_ADAPTER,
    },
  },
};

function toActiveDifficulty(difficulty: Difficulty): ActiveDifficulty {
  return difficulty === 'EXPERT' ? 'expert' : 'normal';
}

function errorResolution(
  code: PresentationAccessErrorCode,
  campaignId: string,
  scenarioKey: string,
  issues?: readonly PresentationValidationIssue[],
): ScenarioRunResolution {
  return {
    status: 'error',
    error: {
      code,
      campaignId,
      scenarioKey,
      ...(issues === undefined ? {} : { issues }),
    },
  };
}

function issuesForScenario(
  issues: readonly PresentationValidationIssue[],
  scenarioNumber: number,
): PresentationValidationIssue[] {
  return issues.filter(
    (issue) => issue.scenarioNumber === undefined || issue.scenarioNumber === scenarioNumber,
  );
}

function resolveRegisteredLayer(
  layer: PresentationLayer,
  scenarioKey: string,
  difficulty: Difficulty,
): ScenarioRunResolution {
  const campaignId = layer.campaignId;
  const scenarioNumber = layer.presentation.scenarioNumbers[scenarioKey];

  if (scenarioNumber === undefined) {
    return errorResolution('UNMAPPED_SCENARIO', campaignId, scenarioKey);
  }

  const sourceScenario = layer.source.scenarios.find(
    (scenario) => scenario.scenarioNumber === scenarioNumber,
  );
  const scenarioInstructions = layer.presentation.instructions[scenarioNumber];

  if (sourceScenario === undefined || scenarioInstructions === undefined) {
    return errorResolution('MISSING_ENTRY', campaignId, scenarioKey);
  }

  const issues = issuesForScenario(
    validatePresentation(layer.campaignId, layer.source, layer.presentation, layer.adapter),
    scenarioNumber,
  );

  if (issues.some((issue) => issue.code === 'MISSING_ENTRY')) {
    return errorResolution('MISSING_ENTRY', campaignId, scenarioKey, issues);
  }

  if (issues.length > 0) {
    return errorResolution('INVALID_PRESENTATION', campaignId, scenarioKey, issues);
  }

  return {
    status: 'ready',
    scenarioNumber,
    entries: scenarioInstructions,
    summaries: layer.presentation.summaries?.[scenarioNumber] ?? [],
    adapter: layer.adapter,
    difficulty: toActiveDifficulty(difficulty),
  };
}

export function resolveScenarioPresentation(
  campaignId: string,
  scenarioKey: string,
  difficulty: Difficulty,
  registry: ScenarioRunRegistry = SCENARIO_RUN_REGISTRY,
): ScenarioRunResolution {
  const registration = registry[campaignId];

  if (registration === undefined) {
    return isActiveCampaignId(campaignId)
      ? { status: 'not-migrated' }
      : errorResolution('UNKNOWN_CAMPAIGN', campaignId, scenarioKey);
  }

  if (registration.status === 'placeholder') {
    return errorResolution('PLACEHOLDER_CAMPAIGN', campaignId, scenarioKey);
  }

  return resolveRegisteredLayer(registration.layer, scenarioKey, difficulty);
}
