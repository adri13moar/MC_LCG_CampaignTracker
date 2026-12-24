import type { ActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';
import type { CampaignRun, Difficulty } from '../../run-lifecycle/domain/campaign-run';

export type InstructionKind = 'setup' | 'victory';
export type EntryDifficulty = 'both' | 'normal' | 'expert';
export type ActiveDifficulty = 'normal' | 'expert';

export interface LocalizedCopy {
  readonly spanish: string;
  readonly english: string;
}

export const BINDING_KINDS = [
  'perPlayerTotal',
  'counter',
  'checkbox',
  'playerPicker',
  'playerChoice',
  'poolAddition',
  'derivedValue',
  'recorded',
  'prose',
] as const;

export type BindingKind = (typeof BINDING_KINDS)[number];

export interface PresentationBinding {
  readonly kind: BindingKind;
  readonly id: string;
}

export interface RulebookInstructionSourceStep {
  readonly textEnglish: string;
  readonly textSpanish: string;
  readonly expertOnly: boolean;
}

export interface RulebookScenarioSource {
  readonly scenarioNumber: number;
  readonly setup: readonly RulebookInstructionSourceStep[];
  readonly victory: readonly RulebookInstructionSourceStep[];
}

export interface RulebookInstructionsSource {
  readonly campaignId: string;
  readonly placeholder: boolean;
  readonly campaignSetup?: readonly RulebookInstructionSourceStep[];
  readonly campaignVictory?: readonly RulebookInstructionSourceStep[];
  readonly scenarios: readonly RulebookScenarioSource[];
}

export interface PresentationInstructionEntry {
  readonly scenarioNumber: number;
  readonly kind: InstructionKind;
  readonly index: number;
  readonly difficulty: EntryDifficulty;
  readonly copy: LocalizedCopy;
  readonly binding?: PresentationBinding;
}

export interface ScenarioInstructions {
  readonly setup: readonly PresentationInstructionEntry[];
  readonly victory: readonly PresentationInstructionEntry[];
}

export interface PresentationSummaryLine {
  readonly id: string;
  readonly copy: LocalizedCopy;
  readonly binding: PresentationBinding;
  readonly targetScenarioNumber?: number;
}

export interface ScenarioPresentation {
  readonly scenarioNumbers: Readonly<Record<string, number>>;
  readonly instructions: Readonly<Record<number, ScenarioInstructions>>;
  readonly summaries?: Readonly<Record<number, readonly PresentationSummaryLine[]>>;
}

export interface CampaignBindingHandler {
  readonly kind: BindingKind;
}

export interface BindingRegistry {
  readonly bindings: Readonly<Record<string, CampaignBindingHandler>>;
}

export interface PerPlayerTotalValues {
  readonly perPlayer: number;
  readonly total: number;
  readonly sourceLabel: string;
}

export interface DerivedValue {
  readonly label: string;
  readonly value: string | number;
}

export interface ResolvedSummaryLine {
  readonly id: string;
  readonly label?: string;
  readonly value?: string | number;
}

export type SummaryLineResolution = readonly ResolvedSummaryLine[];

export type BindingMutationResult =
  | { readonly ok: true; readonly run: CampaignRun }
  | { readonly ok: false; readonly reason: string };

export interface BindingOptionView {
  readonly id: string;
  readonly label: string;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly title?: string;
}

export interface BindingOptionGroup {
  readonly id: string;
  readonly label: string;
  readonly options: readonly BindingOptionView[];
}

export interface CounterBindingHandler extends CampaignBindingHandler {
  readonly kind: 'counter';
  getValue(run: CampaignRun, scenarioKey: string): number;
  setValue(run: CampaignRun, scenarioKey: string, value: number): BindingMutationResult;
}

export interface CheckboxBindingHandler extends CampaignBindingHandler {
  readonly kind: 'checkbox';
  getOptions(run: CampaignRun, scenarioKey: string): readonly BindingOptionView[];
  setSelected(
    run: CampaignRun,
    scenarioKey: string,
    optionId: string,
    selected: boolean,
  ): BindingMutationResult;
}

export interface PlayerPickerBindingHandler extends CampaignBindingHandler {
  readonly kind: 'playerPicker';
  getGroups(run: CampaignRun, scenarioKey: string): readonly BindingOptionGroup[];
  setSelected(
    run: CampaignRun,
    scenarioKey: string,
    groupId: string,
    optionId: string,
    selected: boolean,
  ): BindingMutationResult;
  getCount?(run: CampaignRun, scenarioKey: string): number;
  setCount?(run: CampaignRun, scenarioKey: string, value: number): BindingMutationResult;
}

export interface PlayerChoiceBindingHandler extends CampaignBindingHandler {
  readonly kind: 'playerChoice';
  readonly label: string;
  getEligiblePlayers(run: CampaignRun): readonly number[];
  getValue(run: CampaignRun, playerNumber: number): string | undefined;
  getOptions(run: CampaignRun, playerNumber: number): readonly BindingOptionView[];
  setValue(
    run: CampaignRun,
    playerNumber: number,
    value: string | undefined,
  ): BindingMutationResult;
}

export interface PerPlayerTotalBindingHandler extends CampaignBindingHandler {
  readonly kind: 'perPlayerTotal';
  resolve(run: CampaignRun): PerPlayerTotalValues;
}

export interface DerivedValueBindingHandler extends CampaignBindingHandler {
  readonly kind: 'derivedValue';
  resolve(run: CampaignRun): DerivedValue;
}

export interface RecordedBindingHandler extends CampaignBindingHandler {
  readonly kind: 'recorded';
  resolve(run: CampaignRun, scenarioKey: string, difficulty: Difficulty): ResolvedSummaryLine;
}

export interface PoolAdditionBindingHandler extends CampaignBindingHandler {
  readonly kind: 'poolAddition';
  getGroups(run: CampaignRun, scenarioKey: string): readonly BindingOptionGroup[];
  setSelected(
    run: CampaignRun,
    scenarioKey: string,
    groupId: string,
    optionId: string,
    selected: boolean,
  ): BindingMutationResult;
}

export interface ProseBindingHandler extends CampaignBindingHandler {
  readonly kind: 'prose';
}

export type ScenarioRunBindingHandler =
  | CounterBindingHandler
  | CheckboxBindingHandler
  | PlayerPickerBindingHandler
  | PlayerChoiceBindingHandler
  | PerPlayerTotalBindingHandler
  | DerivedValueBindingHandler
  | RecordedBindingHandler
  | PoolAdditionBindingHandler
  | ProseBindingHandler;

export interface ScenarioRunBindingAdapter extends BindingRegistry {
  readonly bindings: Readonly<Record<string, ScenarioRunBindingHandler>>;
  hasElections(scenarioKey: string): boolean;
  resolveSummaryLines(
    run: CampaignRun,
    scenarioKey: string,
    difficulty: Difficulty,
  ): SummaryLineResolution;
}

export interface PresentationLayer {
  readonly campaignId: ActiveCampaignId;
  readonly source: RulebookInstructionsSource;
  readonly presentation: ScenarioPresentation;
  readonly adapter: ScenarioRunBindingAdapter;
}

export type PresentationValidationCode =
  | 'MISSING_ENTRY'
  | 'EXTRA_ENTRY'
  | 'OUT_OF_ORDER'
  | 'MISSING_COPY'
  | 'BANNED_GLOSSARY'
  | 'INVALID_STYLE'
  | 'UNKNOWN_TOKEN'
  | 'INVALID_BINDING'
  | 'MISSING_VARIANT'
  | 'EXPERT_PHRASE'
  | 'PLACEHOLDER_SOURCE';

export interface PresentationValidationIssue {
  readonly campaignId: string;
  readonly scenarioNumber?: number;
  readonly kind?: InstructionKind;
  readonly index?: number;
  readonly field: string;
  readonly code: PresentationValidationCode;
  readonly message: string;
}

export const PRESENTATION_ACCESS_ERROR_CODES = [
  'PLACEHOLDER_CAMPAIGN',
  'UNMAPPED_SCENARIO',
  'MISSING_ENTRY',
  'INVALID_PRESENTATION',
  'UNKNOWN_CAMPAIGN',
] as const;

export type PresentationAccessErrorCode = (typeof PRESENTATION_ACCESS_ERROR_CODES)[number];

export interface PresentationAccessError {
  readonly code: PresentationAccessErrorCode;
  readonly campaignId?: string;
  readonly scenarioKey?: string;
  readonly message?: string;
  readonly issues?: readonly PresentationValidationIssue[];
}
