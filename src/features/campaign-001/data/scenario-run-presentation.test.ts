import { describe, expect, it } from 'vitest';

import rawRulebookInstructions from '../../../../.sources/data/campaigns/001-the-rise-of-red-skull/rulebookInstructionsData.json';
import { tokenizeInstructionText } from '../../scenario-run-flow/domain/presentation-render';
import type {
  BindingKind,
  BindingRegistry,
  CampaignBindingHandler,
  InstructionKind,
  LocalizedCopy,
  PresentationBinding,
  PresentationInstructionEntry,
  PresentationSummaryLine,
  RulebookInstructionSourceStep,
  RulebookInstructionsSource,
  ScenarioInstructions,
  ScenarioPresentation,
} from '../../scenario-run-flow/domain/presentation-types';
import { validatePresentation } from '../../scenario-run-flow/domain/presentation-validation';
import {
  CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
  CAMPAIGN_001_SCENARIO_RUN_PRESENTATION,
} from './scenario-run-presentation';

const SCENARIO_NUMBERS = [1, 2, 3, 4, 5] as const;
const SOURCE_SETUP_COUNTS = [0, 4, 4, 4, 7] as const;
const SOURCE_VICTORY_COUNTS = [3, 3, 2, 4, 1] as const;
const PRESENTATION_SETUP_COUNTS = [0, 4, 4, 4, 8] as const;
const PRESENTATION_VICTORY_COUNTS = [3, 3, 2, 4, 1] as const;
const TOTAL_SOURCE_INSTRUCTIONS = 32;
const TOTAL_PRESENTATION_ENTRIES = 33;
const SUMMARY_SCENARIO_NUMBERS = [2, 4, 5] as const;
const SPLIT_SCENARIO_NUMBER = 5;
const SPLIT_SETUP_INDEX = 2;
const INSTRUCTION_KINDS: readonly InstructionKind[] = ['setup', 'victory'];
const BANNED_GLOSSARY = /\bidentidad\b/i;
const TERMINAL_PUNCTUATION = /[.!?]$/;

function requireScenarioInstructions(
  presentation: ScenarioPresentation,
  scenarioNumber: number,
): ScenarioInstructions {
  const instructions = presentation.instructions[scenarioNumber];
  if (instructions === undefined) {
    throw new Error(`Expected presentation instructions for scenario ${scenarioNumber}.`);
  }
  return instructions;
}

function requireSummaries(
  presentation: ScenarioPresentation,
): Readonly<Record<number, readonly PresentationSummaryLine[]>> {
  const summaries = presentation.summaries;
  if (summaries === undefined) {
    throw new Error('Expected authored summary lines for campaign 001.');
  }
  return summaries;
}

function summaryLinesFor(
  presentation: ScenarioPresentation,
  scenarioNumber: number,
): readonly PresentationSummaryLine[] {
  const lines = requireSummaries(presentation)[scenarioNumber];
  if (lines === undefined) {
    throw new Error(`Expected authored summary lines for scenario ${scenarioNumber}.`);
  }
  return lines;
}

function allPresentationEntries(
  presentation: ScenarioPresentation,
): PresentationInstructionEntry[] {
  return Object.values(presentation.instructions).flatMap((instructions) => [
    ...instructions.setup,
    ...instructions.victory,
  ]);
}

function sourceStepsFor(
  source: RulebookInstructionsSource,
  scenarioNumber: number,
  kind: InstructionKind,
): readonly RulebookInstructionSourceStep[] {
  const scenario = source.scenarios.find(
    (candidate) => candidate.scenarioNumber === scenarioNumber,
  );
  if (scenario === undefined) {
    throw new Error(`Expected source scenario ${scenarioNumber}.`);
  }
  return kind === 'setup' ? scenario.setup : scenario.victory;
}

function entriesForKind(
  instructions: ScenarioInstructions,
  kind: InstructionKind,
): readonly PresentationInstructionEntry[] {
  return kind === 'setup' ? instructions.setup : instructions.victory;
}

function entriesForGroup(
  presentation: ScenarioPresentation,
  scenarioNumber: number,
  kind: InstructionKind,
  index: number,
): PresentationInstructionEntry[] {
  return entriesForKind(requireScenarioInstructions(presentation, scenarioNumber), kind).filter(
    (entry) =>
      entry.scenarioNumber === scenarioNumber && entry.kind === kind && entry.index === index,
  );
}

function requireSingleEntry(
  entries: readonly PresentationInstructionEntry[],
  context: string,
): PresentationInstructionEntry {
  expect(entries.length, `Expected exactly one presentation entry for ${context}.`).toBe(1);
  const [entry] = entries;
  if (entry === undefined) {
    throw new Error(`Expected exactly one presentation entry for ${context}.`);
  }
  return entry;
}

function requireEntryWithDifficulty(
  entries: readonly PresentationInstructionEntry[],
  difficulty: PresentationInstructionEntry['difficulty'],
  context: string,
): PresentationInstructionEntry {
  const entry = entries.find((candidate) => candidate.difficulty === difficulty);
  if (entry === undefined) {
    throw new Error(`Expected a ${difficulty} entry for ${context}.`);
  }
  return entry;
}

function printedOrderRank(entry: PresentationInstructionEntry): number {
  return entry.index * 2 + (entry.difficulty === 'expert' ? 1 : 0);
}

function assertNoRawTokens(text: string, context: string): void {
  expect(text, `${context} must not contain the {set-icon} token`).not.toContain('{set-icon}');
  const withoutPerPlayer = text.split('{per-player}').join('');
  expect(
    withoutPerPlayer,
    `${context} must not contain braces outside the exact {per-player} token`,
  ).not.toMatch(/[{}]/);
}

function assertCopyQuality(copy: LocalizedCopy, context: string): void {
  expect(copy.spanish, `${context} Spanish copy must not be empty`).not.toBe('');
  expect(copy.english, `${context} English copy must not be empty`).not.toBe('');
  expect(copy.spanish, `${context} Spanish copy must be trimmed`).toBe(copy.spanish.trim());
  expect(copy.english, `${context} English copy must be trimmed`).toBe(copy.english.trim());
  expect(copy.spanish, `${context} Spanish copy needs terminal punctuation`).toMatch(
    TERMINAL_PUNCTUATION,
  );
  expect(copy.english, `${context} English copy needs terminal punctuation`).toMatch(
    TERMINAL_PUNCTUATION,
  );
  expect(copy.spanish, `${context} Spanish copy must not use straight double quotes`).not.toContain(
    '"',
  );
  expect(copy.spanish, `${context} Spanish copy must not use banned glossary`).not.toMatch(
    BANNED_GLOSSARY,
  );
  assertNoRawTokens(copy.spanish, `${context} Spanish copy`);
  assertNoRawTokens(copy.english, `${context} English copy`);
}

function assertSourceCurlyQuotesPreserved(
  source: RulebookInstructionsSource,
  presentation: ScenarioPresentation,
): void {
  for (const scenario of source.scenarios) {
    for (const kind of INSTRUCTION_KINDS) {
      const steps = kind === 'setup' ? scenario.setup : scenario.victory;
      steps.forEach((step, index) => {
        if (!step.textSpanish.includes('“')) {
          return;
        }
        const entries = entriesForGroup(presentation, scenario.scenarioNumber, kind, index);
        expect(
          entries.length,
          `Expected entries for scenario ${scenario.scenarioNumber} ${kind} index ${index}`,
        ).toBeGreaterThan(0);
        for (const entry of entries) {
          const context = `scenario ${entry.scenarioNumber} ${entry.kind} index ${entry.index} (${entry.difficulty})`;
          expect(entry.copy.spanish, `${context} must keep opening curly quotes`).toContain('“');
          expect(entry.copy.spanish, `${context} must keep closing curly quotes`).toContain('”');
        }
      });
    }
  }
}

function referencedBindings(presentation: ScenarioPresentation): PresentationBinding[] {
  const bindings: PresentationBinding[] = [];
  for (const entry of allPresentationEntries(presentation)) {
    if (entry.binding !== undefined) {
      bindings.push(entry.binding);
    }
  }
  for (const lines of Object.values(requireSummaries(presentation))) {
    for (const line of lines) {
      bindings.push(line.binding);
    }
  }
  return bindings;
}

function buildBindingRegistry(presentation: ScenarioPresentation): BindingRegistry {
  const handlers: Record<string, CampaignBindingHandler> = {};
  for (const binding of referencedBindings(presentation)) {
    expect(binding.id.trim(), `Binding id for kind ${binding.kind} must not be empty`).not.toBe('');
    const existing = handlers[binding.id];
    if (existing !== undefined) {
      expect(
        existing.kind,
        `Binding id "${binding.id}" must not be referenced with conflicting kinds`,
      ).toBe(binding.kind);
      continue;
    }
    handlers[binding.id] = { kind: binding.kind };
  }
  return { bindings: handlers };
}

function requireHandler(
  registry: BindingRegistry,
  binding: PresentationBinding,
): CampaignBindingHandler {
  const handler = registry.bindings[binding.id];
  if (handler === undefined) {
    throw new Error(`Expected binding handler "${binding.id}" to be registered.`);
  }
  return handler;
}

describe('campaign 001 rulebook instruction source', () => {
  it('pins the source shape and direct JSON import', () => {
    const source = CAMPAIGN_001_RULEBOOK_INSTRUCTIONS;

    expect(source.campaignId).toBe('001');
    expect(source.placeholder).toBe(false);
    expect(source.scenarios).toHaveLength(5);
    expect(source.scenarios.map((scenario) => scenario.scenarioNumber)).toEqual([
      ...SCENARIO_NUMBERS,
    ]);
    expect(source.scenarios.map((scenario) => scenario.setup.length)).toEqual([
      ...SOURCE_SETUP_COUNTS,
    ]);
    expect(source.scenarios.map((scenario) => scenario.victory.length)).toEqual([
      ...SOURCE_VICTORY_COUNTS,
    ]);

    const totalInstructions = source.scenarios.reduce(
      (total, scenario) => total + scenario.setup.length + scenario.victory.length,
      0,
    );
    expect(totalInstructions).toBe(TOTAL_SOURCE_INSTRUCTIONS);
    expect(source).toEqual(rawRulebookInstructions);
  });
});

describe('campaign 001 scenario run presentation entries', () => {
  it('covers every source instruction with 33 entries in printed order', () => {
    const presentation = CAMPAIGN_001_SCENARIO_RUN_PRESENTATION;
    const entries = allPresentationEntries(presentation);

    expect(entries).toHaveLength(TOTAL_PRESENTATION_ENTRIES);
    expect(presentation.scenarioNumbers).toEqual({
      scenario1: 1,
      scenario2: 2,
      scenario3: 3,
      scenario4: 4,
      scenario5: 5,
    });
    expect(
      SCENARIO_NUMBERS.map(
        (scenarioNumber) => requireScenarioInstructions(presentation, scenarioNumber).setup.length,
      ),
    ).toEqual([...PRESENTATION_SETUP_COUNTS]);
    expect(
      SCENARIO_NUMBERS.map(
        (scenarioNumber) =>
          requireScenarioInstructions(presentation, scenarioNumber).victory.length,
      ),
    ).toEqual([...PRESENTATION_VICTORY_COUNTS]);

    for (const scenarioNumber of SCENARIO_NUMBERS) {
      const instructions = requireScenarioInstructions(presentation, scenarioNumber);
      for (const kind of INSTRUCTION_KINDS) {
        const kindEntries = entriesForKind(instructions, kind);
        const ranks = kindEntries.map(printedOrderRank);
        const sortedRanks = [...ranks].sort((left, right) => left - right);
        expect(ranks, `Printed order for scenario ${scenarioNumber} ${kind}`).toEqual(sortedRanks);

        const sourceSteps = sourceStepsFor(
          CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
          scenarioNumber,
          kind,
        );
        sourceSteps.forEach((sourceStep, index) => {
          const group = entriesForGroup(presentation, scenarioNumber, kind, index);
          const context = `scenario ${scenarioNumber} ${kind} index ${index}`;

          if (sourceStep.expertOnly) {
            const entry = requireSingleEntry(group, context);
            expect(entry.difficulty, `${context} difficulty`).toBe('expert');
            return;
          }

          if (
            scenarioNumber === SPLIT_SCENARIO_NUMBER &&
            kind === 'setup' &&
            index === SPLIT_SETUP_INDEX
          ) {
            expect(
              group.map((entry) => entry.difficulty),
              `${context} split difficulties`,
            ).toEqual(['normal', 'expert']);
            return;
          }

          const entry = requireSingleEntry(group, context);
          expect(entry.difficulty, `${context} difficulty`).toBe('both');
        });
      }
    }
  });

  it('authors standardized bilingual copy for every entry', () => {
    const entries = allPresentationEntries(CAMPAIGN_001_SCENARIO_RUN_PRESENTATION);
    expect(entries).toHaveLength(TOTAL_PRESENTATION_ENTRIES);

    entries.forEach((entry, position) => {
      assertCopyQuality(
        entry.copy,
        `entry ${position} (scenario ${entry.scenarioNumber} ${entry.kind} ${entry.index}, ${entry.difficulty})`,
      );
    });

    assertSourceCurlyQuotesPreserved(
      CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
      CAMPAIGN_001_SCENARIO_RUN_PRESENTATION,
    );
  });

  it('splits scenario 5 setup index 2 into normal derived and expert per-player entries', () => {
    const presentation = CAMPAIGN_001_SCENARIO_RUN_PRESENTATION;
    const group = entriesForGroup(
      presentation,
      SPLIT_SCENARIO_NUMBER,
      'setup',
      SPLIT_SETUP_INDEX,
    );
    const context = 'scenario 5 setup index 2';

    expect(group.map((entry) => entry.difficulty), `${context} order`).toEqual([
      'normal',
      'expert',
    ]);

    const normalEntry = requireEntryWithDifficulty(group, 'normal', context);
    const expertEntry = requireEntryWithDifficulty(group, 'expert', context);

    expect(normalEntry.binding?.kind, `${context} normal binding kind`).toBe('derivedValue');
    expect(normalEntry.copy.spanish).not.toContain('{per-player}');
    expect(normalEntry.copy.spanish).toContain('contadores de Demora');

    expect(expertEntry.binding?.kind, `${context} expert binding kind`).toBe('perPlayerTotal');
    expect(expertEntry.copy.spanish).toContain('{per-player}');
    expect(expertEntry.copy.english).toContain('{per-player}');
    expect(expertEntry.copy.spanish).toContain('Amenaza');
  });

  it('maps every expertOnly source instruction to one expert entry without redundant expert phrasing', () => {
    const presentation = CAMPAIGN_001_SCENARIO_RUN_PRESENTATION;
    let expertOnlyCount = 0;

    for (const scenario of CAMPAIGN_001_RULEBOOK_INSTRUCTIONS.scenarios) {
      for (const kind of INSTRUCTION_KINDS) {
        const steps = kind === 'setup' ? scenario.setup : scenario.victory;
        steps.forEach((step, index) => {
          if (!step.expertOnly) {
            return;
          }
          expertOnlyCount += 1;
          const group = entriesForGroup(presentation, scenario.scenarioNumber, kind, index);
          const entry = requireSingleEntry(
            group,
            `expertOnly source scenario ${scenario.scenarioNumber} ${kind} index ${index}`,
          );
          expect(entry.difficulty).toBe('expert');
          expect(entry.copy.spanish).not.toMatch(/en modo Experto/i);
        });
      }
    }

    expect(expertOnlyCount).toBeGreaterThan(0);
  });
});

describe('campaign 001 summary lines', () => {
  it('authors valid summary copy and resolvable bindings for scenarios 2, 4 and 5', () => {
    const presentation = CAMPAIGN_001_SCENARIO_RUN_PRESENTATION;
    const registry = buildBindingRegistry(presentation);
    const summaries = requireSummaries(presentation);

    for (const scenarioNumber of SUMMARY_SCENARIO_NUMBERS) {
      expect(
        summaries[scenarioNumber],
        `Expected summary lines for scenario ${scenarioNumber}.`,
      ).toBeDefined();
      expect(summaryLinesFor(presentation, scenarioNumber).length).toBeGreaterThan(0);
    }

    for (const [scenarioKey, lines] of Object.entries(summaries)) {
      const ids = lines.map((line) => line.id);
      ids.forEach((id) => {
        expect(id, `Summary id in scenario ${scenarioKey} must not be empty.`).not.toBe('');
        expect(id, `Summary id in scenario ${scenarioKey} must be trimmed.`).toBe(id.trim());
      });
      expect(
        new Set(ids).size,
        `Summary ids in scenario ${scenarioKey} must be unique.`,
      ).toBe(ids.length);

      lines.forEach((line, index) => {
        const context = `summary line "${line.id}" (scenario ${scenarioKey}, index ${index})`;
        assertCopyQuality(line.copy, context);
        expect(
          ['recorded', 'derivedValue'],
          `${context} binding kind must be recorded or derivedValue`,
        ).toContain(line.binding.kind);
        const handler = requireHandler(registry, line.binding);
        expect(handler.kind, `${context} handler kind must match binding kind`).toBe(
          line.binding.kind,
        );
      });
    }

    const scenario2Targeting = summaryLinesFor(presentation, 2).filter(
      (line) => line.targetScenarioNumber === 5,
    );
    expect(
      scenario2Targeting.length,
      'Expected a scenario 2 summary line targeting scenario 5.',
    ).toBeGreaterThan(0);
    const scenario2Spanish = scenario2Targeting.map((line) => line.copy.spanish).join(' ');
    expect(scenario2Spanish).toContain('contadores de Demora');
    expect(scenario2Spanish).toContain('Amenaza');

    const scenario4Targeting = summaryLinesFor(presentation, 4).filter(
      (line) => line.targetScenarioNumber === 5,
    );
    expect(
      scenario4Targeting.length,
      'Expected a scenario 4 summary line targeting scenario 5.',
    ).toBeGreaterThan(0);
    const scenario4Spanish = scenario4Targeting.map((line) => line.copy.spanish).join(' ');
    expect(scenario4Spanish).toContain('carta de Encuentro');
    expect(scenario4Spanish).toMatch(/(experto|enfrentad)/i);

    const scenario5Spanish = summaryLinesFor(presentation, 5)
      .map((line) => line.copy.spanish)
      .join(' ');
    expect(scenario5Spanish).toContain('campaña');
  });
});

describe('campaign 001 presentation validation', () => {
  it('validates clean with a matching binding registry and wires recording and election handlers', () => {
    const presentation = CAMPAIGN_001_SCENARIO_RUN_PRESENTATION;
    const registry = buildBindingRegistry(presentation);
    const kinds = new Set<BindingKind>(
      Object.values(registry.bindings).map((handler) => handler.kind),
    );

    expect(kinds.has('perPlayerTotal'), 'perPlayerTotal handler must be wired').toBe(true);
    expect(kinds.has('derivedValue'), 'derivedValue handler must be wired').toBe(true);
    expect(kinds.has('recorded'), 'recorded handler must be wired').toBe(true);
    expect(kinds.has('playerChoice'), 'playerChoice handler must be wired').toBe(true);
    expect(
      kinds.has('counter') || kinds.has('checkbox') || kinds.has('playerPicker'),
      'At least one recording control handler must be wired',
    ).toBe(true);

    expect(
      validatePresentation(
        '001',
        CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
        presentation,
        registry,
      ),
    ).toEqual([]);
  });
});

describe('campaign 001 presentation token rendering fixture', () => {
  it('renders a {set-icon} fixture token as an ordered segment without raw tokens', () => {
    const segments = tokenizeInstructionText('Coloca {set-icon} 3 fichas de Amenaza.');

    expect(segments).toEqual([
      { kind: 'text', text: 'Coloca ' },
      { kind: 'setIcon' },
      { kind: 'text', text: ' 3 fichas de Amenaza.' },
    ]);

    const renderedText = segments
      .filter(
        (segment): segment is { readonly kind: 'text'; readonly text: string } =>
          segment.kind === 'text',
      )
      .map((segment) => segment.text)
      .join('');
    expect(renderedText).not.toContain('{');
    expect(renderedText).not.toContain('}');
    expect(renderedText).not.toContain('{set-icon}');
  });
});
