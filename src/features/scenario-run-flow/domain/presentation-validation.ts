import { BINDING_KINDS } from './presentation-types';
import type {
  BindingKind,
  BindingRegistry,
  InstructionKind,
  LocalizedCopy,
  PresentationInstructionEntry,
  PresentationSummaryLine,
  PresentationValidationCode,
  PresentationValidationIssue,
  RulebookInstructionSourceStep,
  RulebookInstructionsSource,
  RulebookScenarioSource,
  ScenarioPresentation,
} from './presentation-types';

interface IssueLocation {
  readonly scenarioNumber?: number;
  readonly kind?: InstructionKind;
  readonly index?: number;
}

const INSTRUCTION_KINDS: readonly InstructionKind[] = ['setup', 'victory'];
const BANNED_GLOSSARY_PATTERN = /\bidentidad\b/i;
const EXPERT_PHRASE_PATTERN = /en modo experto/i;

function isBindingKind(value: string): value is BindingKind {
  return (BINDING_KINDS as readonly string[]).includes(value);
}

function makeIssue(
  campaignId: string,
  code: PresentationValidationCode,
  field: string,
  message: string,
  location: IssueLocation = {},
): PresentationValidationIssue {
  return {
    campaignId,
    code,
    field,
    message,
    ...(location.scenarioNumber === undefined ? {} : { scenarioNumber: location.scenarioNumber }),
    ...(location.kind === undefined ? {} : { kind: location.kind }),
    ...(location.index === undefined ? {} : { index: location.index }),
  };
}

function stepsForKind(
  scenario: RulebookScenarioSource,
  kind: InstructionKind,
): readonly RulebookInstructionSourceStep[] {
  return kind === 'setup' ? scenario.setup : scenario.victory;
}

function hasUnknownToken(text: string): boolean {
  const stripped = text.split('{per-player}').join('').split('{set-icon}').join('');
  return stripped.includes('{') || stripped.includes('}');
}

function hasPerPlayerToken(copy: LocalizedCopy): boolean {
  return copy.spanish.includes('{per-player}') || copy.english.includes('{per-player}');
}

function hasTerminalSentencePunctuation(text: string): boolean {
  const trimmed = text.trimEnd();
  if (trimmed.length === 0) return false;
  const lastCharacter = trimmed[trimmed.length - 1];
  return lastCharacter === '.' || lastCharacter === '!' || lastCharacter === '?';
}

function validateCopyRules(
  campaignId: string,
  copy: LocalizedCopy,
  location: IssueLocation,
): PresentationValidationIssue[] {
  const issues: PresentationValidationIssue[] = [];
  const fields = [
    { field: 'spanish', text: copy.spanish, isSpanish: true },
    { field: 'english', text: copy.english, isSpanish: false },
  ] as const;

  for (const { field, text, isSpanish } of fields) {
    if (text.trim().length === 0) {
      issues.push(
        makeIssue(campaignId, 'MISSING_COPY', field, `${field} copy is required.`, location),
      );
      continue;
    }

    if (hasUnknownToken(text)) {
      issues.push(
        makeIssue(
          campaignId,
          'UNKNOWN_TOKEN',
          field,
          `${field} copy contains an unknown or malformed token.`,
          location,
        ),
      );
    }

    if (!isSpanish) continue;

    if (BANNED_GLOSSARY_PATTERN.test(text)) {
      issues.push(
        makeIssue(
          campaignId,
          'BANNED_GLOSSARY',
          field,
          'Spanish copy uses the banned glossary variant "identidad".',
          location,
        ),
      );
    }

    if (text.includes('"')) {
      issues.push(
        makeIssue(
          campaignId,
          'INVALID_STYLE',
          field,
          'Spanish copy must use curly quotes instead of straight double quotes.',
          location,
        ),
      );
    }

    if (!hasTerminalSentencePunctuation(text)) {
      issues.push(
        makeIssue(
          campaignId,
          'INVALID_STYLE',
          field,
          'Spanish copy must end with sentence punctuation.',
          location,
        ),
      );
    }
  }

  return issues;
}

function validateInstructionBinding(
  campaignId: string,
  entry: PresentationInstructionEntry,
  adapter: BindingRegistry,
  location: IssueLocation,
): PresentationValidationIssue[] {
  const issues: PresentationValidationIssue[] = [];
  const binding = entry.binding;

  if (hasPerPlayerToken(entry.copy) && (binding === undefined || binding.kind !== 'perPlayerTotal')) {
    issues.push(
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        'The {per-player} token requires a perPlayerTotal binding.',
        location,
      ),
    );
  }

  if (binding === undefined) return issues;

  if (!isBindingKind(binding.kind)) {
    issues.push(
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        `Unknown binding kind "${String(binding.kind)}".`,
        location,
      ),
    );
    return issues;
  }

  if (binding.kind === 'prose') return issues;

  const handler = adapter.bindings[binding.id];
  if (handler === undefined) {
    issues.push(
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        `Binding handler "${binding.id}" is not registered.`,
        location,
      ),
    );
    return issues;
  }

  if (handler.kind !== binding.kind) {
    issues.push(
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        `Binding handler "${binding.id}" has kind "${handler.kind}" but "${binding.kind}" was expected.`,
        location,
      ),
    );
  }

  return issues;
}

function validateSummaryBinding(
  campaignId: string,
  line: PresentationSummaryLine,
  adapter: BindingRegistry,
  location: IssueLocation,
): PresentationValidationIssue[] {
  const binding = line.binding;

  if (binding.kind !== 'recorded' && binding.kind !== 'derivedValue') {
    return [
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        'Summary line bindings must be recorded or derivedValue.',
        location,
      ),
    ];
  }

  const handler = adapter.bindings[binding.id];
  if (handler === undefined) {
    return [
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        `Binding handler "${binding.id}" is not registered.`,
        location,
      ),
    ];
  }

  if (handler.kind !== binding.kind) {
    return [
      makeIssue(
        campaignId,
        'INVALID_BINDING',
        'binding',
        `Binding handler "${binding.id}" has kind "${handler.kind}" but "${binding.kind}" was expected.`,
        location,
      ),
    ];
  }

  return [];
}

function validateExpertOnlyGroup(
  campaignId: string,
  group: readonly PresentationInstructionEntry[],
  location: IssueLocation,
): PresentationValidationIssue[] {
  if (group.length === 0) {
    return [
      makeIssue(
        campaignId,
        'MISSING_ENTRY',
        'entry',
        'A source expertOnly instruction requires one expert presentation entry.',
        location,
      ),
    ];
  }

  const issues: PresentationValidationIssue[] = [];
  const expertEntries = group.filter((entry) => entry.difficulty === 'expert');
  const otherEntries = group.filter((entry) => entry.difficulty !== 'expert');

  if (expertEntries.length === 0) {
    issues.push(
      makeIssue(
        campaignId,
        'EXTRA_ENTRY',
        'difficulty',
        'An expertOnly source instruction only accepts one expert entry.',
        location,
      ),
    );
    return issues;
  }

  if (expertEntries.length > 1) {
    issues.push(
      makeIssue(
        campaignId,
        'EXTRA_ENTRY',
        'difficulty',
        'An expertOnly source instruction requires exactly one expert entry.',
        location,
      ),
    );
  }

  if (otherEntries.length > 0) {
    issues.push(
      makeIssue(
        campaignId,
        'EXTRA_ENTRY',
        'difficulty',
        'An expertOnly source instruction cannot include non-expert entries.',
        location,
      ),
    );
  }

  return issues;
}

function validateSharedGroup(
  campaignId: string,
  group: readonly PresentationInstructionEntry[],
  location: IssueLocation,
): PresentationValidationIssue[] {
  if (group.length === 0) {
    return [
      makeIssue(
        campaignId,
        'MISSING_ENTRY',
        'entry',
        'A source instruction requires a both entry or a complete normal and expert pair.',
        location,
      ),
    ];
  }

  const bothEntries = group.filter((entry) => entry.difficulty === 'both');
  const normalEntries = group.filter((entry) => entry.difficulty === 'normal');
  const expertEntries = group.filter((entry) => entry.difficulty === 'expert');
  const unknownEntries = group.filter(
    (entry) =>
      entry.difficulty !== 'both' && entry.difficulty !== 'normal' && entry.difficulty !== 'expert',
  );

  const validSingle = bothEntries.length === 1 && group.length === 1;
  const validPair =
    bothEntries.length === 0 &&
    normalEntries.length === 1 &&
    expertEntries.length === 1 &&
    unknownEntries.length === 0 &&
    group.length === 2;

  if (validSingle || validPair) {
    return [];
  }

  const issues: PresentationValidationIssue[] = [];

  if (unknownEntries.length > 0) {
    issues.push(
      makeIssue(
        campaignId,
        'EXTRA_ENTRY',
        'difficulty',
        'Presentation entries must use a valid difficulty value.',
        location,
      ),
    );
  }

  if (bothEntries.length > 0) {
    issues.push(
      makeIssue(
        campaignId,
        'EXTRA_ENTRY',
        'difficulty',
        'A source instruction cannot mix both and split entries or duplicate entries.',
        location,
      ),
    );
    return issues;
  }

  if (normalEntries.length === 0 || expertEntries.length === 0) {
    issues.push(
      makeIssue(
        campaignId,
        'MISSING_VARIANT',
        'difficulty',
        'A split source instruction requires both a normal and an expert entry.',
        location,
      ),
    );
  }

  if (normalEntries.length > 1 || expertEntries.length > 1) {
    issues.push(
      makeIssue(
        campaignId,
        'EXTRA_ENTRY',
        'difficulty',
        'A split source instruction accepts only one normal and one expert entry.',
        location,
      ),
    );
  }

  return issues;
}

function validateSourceShapeAndOrder(
  campaignId: string,
  sourceScenarios: ReadonlyMap<number, RulebookScenarioSource>,
  entries: readonly PresentationInstructionEntry[],
): PresentationValidationIssue[] {
  const issues: PresentationValidationIssue[] = [];

  for (const sourceScenario of sourceScenarios.values()) {
    for (const kind of INSTRUCTION_KINDS) {
      const sourceSteps = stepsForKind(sourceScenario, kind);
      const kindEntries = entries.filter(
        (entry) => entry.scenarioNumber === sourceScenario.scenarioNumber && entry.kind === kind,
      );
      const locationBase: IssueLocation = {
        scenarioNumber: sourceScenario.scenarioNumber,
        kind,
      };

      let lastRank = Number.NEGATIVE_INFINITY;
      for (const entry of kindEntries) {
        if (!Number.isInteger(entry.index) || entry.index < 0 || entry.index >= sourceSteps.length) {
          continue;
        }
        const rank = entry.index * 2 + (entry.difficulty === 'expert' ? 1 : 0);
        if (rank < lastRank) {
          issues.push(
            makeIssue(
              campaignId,
              'OUT_OF_ORDER',
              'order',
              'Presentation entries must preserve printed source order, with normal before expert.',
              { ...locationBase, index: entry.index },
            ),
          );
        } else {
          lastRank = rank;
        }
      }

      for (let index = 0; index < sourceSteps.length; index += 1) {
        const sourceStep = sourceSteps[index];
        const group = kindEntries.filter((entry) => entry.index === index);
        const location: IssueLocation = { ...locationBase, index };
        issues.push(
          ...(sourceStep.expertOnly
            ? validateExpertOnlyGroup(campaignId, group, location)
            : validateSharedGroup(campaignId, group, location)),
        );
      }
    }
  }

  return issues;
}

export function validatePresentation(
  campaignId: string,
  source: RulebookInstructionsSource,
  presentation: ScenarioPresentation,
  adapter: BindingRegistry,
): PresentationValidationIssue[] {
  if (source.placeholder) {
    return [
      makeIssue(
        campaignId,
        'PLACEHOLDER_SOURCE',
        'placeholder',
        'Placeholder campaigns cannot register a presentation layer.',
      ),
    ];
  }

  const sourceScenarios = new Map<number, RulebookScenarioSource>();
  for (const scenario of source.scenarios) {
    sourceScenarios.set(scenario.scenarioNumber, scenario);
  }

  const entries: PresentationInstructionEntry[] = [];
  for (const scenarioInstructions of Object.values(presentation.instructions)) {
    entries.push(...scenarioInstructions.setup, ...scenarioInstructions.victory);
  }

  const issues: PresentationValidationIssue[] = [];

  for (const entry of entries) {
    const location: IssueLocation = {
      scenarioNumber: entry.scenarioNumber,
      kind: entry.kind,
      index: entry.index,
    };
    const sourceScenario = sourceScenarios.get(entry.scenarioNumber);
    const sourceSteps =
      sourceScenario === undefined ? undefined : stepsForKind(sourceScenario, entry.kind);
    const isInSource =
      sourceSteps !== undefined &&
      Number.isInteger(entry.index) &&
      entry.index >= 0 &&
      entry.index < sourceSteps.length;

    if (!isInSource) {
      issues.push(
        makeIssue(
          campaignId,
          'EXTRA_ENTRY',
          sourceScenario === undefined ? 'scenarioNumber' : 'index',
          sourceScenario === undefined
            ? `Scenario ${entry.scenarioNumber} is not present in the instruction source.`
            : `Presentation entry index ${entry.index} is out of range for its source instruction list.`,
          location,
        ),
      );
    } else if (sourceSteps !== undefined) {
      const sourceStep = sourceSteps[entry.index];
      if (
        sourceStep.expertOnly &&
        entry.difficulty === 'expert' &&
        EXPERT_PHRASE_PATTERN.test(entry.copy.spanish)
      ) {
        issues.push(
          makeIssue(
            campaignId,
            'EXPERT_PHRASE',
            'spanish',
            'An expertOnly entry must not repeat the "en modo Experto" phrase.',
            location,
          ),
        );
      }
    }

    issues.push(...validateCopyRules(campaignId, entry.copy, location));
    issues.push(...validateInstructionBinding(campaignId, entry, adapter, location));
  }

  issues.push(...validateSourceShapeAndOrder(campaignId, sourceScenarios, entries));

  if (presentation.summaries !== undefined) {
    for (const [scenarioKey, lines] of Object.entries(presentation.summaries)) {
      const scenarioNumber = Number(scenarioKey);
      for (const line of lines) {
        const location: IssueLocation = { scenarioNumber };
        issues.push(...validateCopyRules(campaignId, line.copy, location));
        issues.push(...validateSummaryBinding(campaignId, line, adapter, location));
      }
    }
  }

  return issues;
}
