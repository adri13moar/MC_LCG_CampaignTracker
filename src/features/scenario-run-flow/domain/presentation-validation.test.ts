import { describe, expect, it } from 'vitest';

import type {
  BindingKind,
  BindingRegistry,
  InstructionKind,
  LocalizedCopy,
  PresentationInstructionEntry,
  PresentationSummaryLine,
  PresentationValidationIssue,
  RulebookInstructionSourceStep,
  RulebookInstructionsSource,
  RulebookScenarioSource,
  ScenarioPresentation,
} from './presentation-types';
import { validatePresentation } from './presentation-validation';

interface ValidFixture {
  campaignId: string;
  source: RulebookInstructionsSource;
  presentation: ScenarioPresentation;
  adapter: BindingRegistry;
}

interface IssueLocator {
  campaignId: string;
  scenarioNumber?: number;
  kind?: InstructionKind;
  index?: number;
  field?: string;
}

function copyOf(spanish: string, english: string): LocalizedCopy {
  return { spanish, english };
}

function sourceStep(overrides: Partial<RulebookInstructionSourceStep> = {}): RulebookInstructionSourceStep {
  return {
    textEnglish: 'Prepare the deck.',
    textSpanish: 'Prepara el mazo.',
    expertOnly: false,
    ...overrides,
  };
}

function makeSource(
  scenarios: readonly RulebookScenarioSource[],
  placeholder = false,
): RulebookInstructionsSource {
  return {
    campaignId: '001',
    placeholder,
    scenarios,
  };
}

function entry(overrides: Partial<PresentationInstructionEntry> = {}): PresentationInstructionEntry {
  return {
    scenarioNumber: 2,
    kind: 'setup',
    index: 0,
    difficulty: 'both',
    copy: copyOf('Prepara el mazo.', 'Prepare the deck.'),
    ...overrides,
  };
}

function summaryLine(overrides: Partial<PresentationSummaryLine> = {}): PresentationSummaryLine {
  return {
    id: 'summary-s2-derived',
    copy: copyOf(
      'Escenario 5: 1 ficha de Amenaza por los contadores de Demora.',
      'Scenario 5: 1 threat token from the delay counters.',
    ),
    binding: { kind: 'derivedValue', id: 's2-delay-derived' },
    ...overrides,
  };
}

function makeValidFixture(): ValidFixture {
  const source = makeSource([
    {
      scenarioNumber: 2,
      setup: [
        sourceStep(),
        sourceStep({
          textEnglish: 'Place the threat.',
          textSpanish: 'Coloca la Amenaza.',
        }),
      ],
      victory: [
        sourceStep({
          textEnglish: 'Place the encounter card.',
          textSpanish: 'Coloca la carta de Encuentro.',
          expertOnly: true,
        }),
      ],
    },
  ]);

  const presentation: ScenarioPresentation = {
    scenarioNumbers: { scenario2: 2 },
    instructions: {
      2: {
        setup: [
          {
            scenarioNumber: 2,
            kind: 'setup',
            index: 0,
            difficulty: 'both',
            copy: copyOf('Prepara el mazo.', 'Prepare the deck.'),
          },
          {
            scenarioNumber: 2,
            kind: 'setup',
            index: 1,
            difficulty: 'normal',
            copy: copyOf('Coloca la Amenaza.', 'Place the threat.'),
            binding: { kind: 'derivedValue', id: 's2-delay-derived' },
          },
          {
            scenarioNumber: 2,
            kind: 'setup',
            index: 1,
            difficulty: 'expert',
            copy: copyOf(
              'Coloca {per-player} fichas de Amenaza.',
              'Place {per-player} threat tokens.',
            ),
            binding: { kind: 'perPlayerTotal', id: 's2-delay' },
          },
        ],
        victory: [
          {
            scenarioNumber: 2,
            kind: 'victory',
            index: 0,
            difficulty: 'expert',
            copy: copyOf(
              'Coloca {set-icon} carta de Encuentro.',
              'Place the {set-icon} encounter card.',
            ),
          },
        ],
      },
    },
    summaries: {
      2: [
        summaryLine(),
        summaryLine({
          id: 'summary-s2-recorded',
          copy: copyOf('Registra 2 fichas de Amenaza.', 'Record 2 threat tokens.'),
          binding: { kind: 'recorded', id: 's2-recorded' },
        }),
      ],
    },
  };

  const adapter: BindingRegistry = {
    bindings: {
      's2-delay': { kind: 'perPlayerTotal' },
      's2-delay-derived': { kind: 'derivedValue' },
      's2-recorded': { kind: 'recorded' },
    },
  };

  return { campaignId: '001', source, presentation, adapter };
}

function withSetup(
  presentation: ScenarioPresentation,
  scenarioNumber: number,
  update: (entries: readonly PresentationInstructionEntry[]) => readonly PresentationInstructionEntry[],
): ScenarioPresentation {
  const scenario = presentation.instructions[scenarioNumber];
  return {
    ...presentation,
    instructions: {
      ...presentation.instructions,
      [scenarioNumber]: {
        setup: update(scenario.setup),
        victory: scenario.victory,
      },
    },
  };
}

function withVictory(
  presentation: ScenarioPresentation,
  scenarioNumber: number,
  update: (entries: readonly PresentationInstructionEntry[]) => readonly PresentationInstructionEntry[],
): ScenarioPresentation {
  const scenario = presentation.instructions[scenarioNumber];
  return {
    ...presentation,
    instructions: {
      ...presentation.instructions,
      [scenarioNumber]: {
        setup: scenario.setup,
        victory: update(scenario.victory),
      },
    },
  };
}

function withSummaries(
  presentation: ScenarioPresentation,
  scenarioNumber: number,
  summaries: readonly PresentationSummaryLine[],
): ScenarioPresentation {
  return {
    ...presentation,
    summaries: {
      ...(presentation.summaries ?? {}),
      [scenarioNumber]: summaries,
    },
  };
}

function updateSetupEntry(
  presentation: ScenarioPresentation,
  index: number,
  update: (current: PresentationInstructionEntry) => PresentationInstructionEntry,
  difficulty?: PresentationInstructionEntry['difficulty'],
): ScenarioPresentation {
  return withSetup(presentation, 2, (entries) =>
    entries.map((current) =>
      current.scenarioNumber === 2 &&
      current.kind === 'setup' &&
      current.index === index &&
      (difficulty === undefined || current.difficulty === difficulty)
        ? update(current)
        : current,
    ),
  );
}

function updateVictoryEntry(
  presentation: ScenarioPresentation,
  index: number,
  update: (current: PresentationInstructionEntry) => PresentationInstructionEntry,
): ScenarioPresentation {
  return withVictory(presentation, 2, (entries) =>
    entries.map((current) =>
      current.scenarioNumber === 2 && current.kind === 'victory' && current.index === index
        ? update(current)
        : current,
    ),
  );
}

function findIssue(
  issues: readonly PresentationValidationIssue[],
  code: string,
  locator: IssueLocator,
): PresentationValidationIssue {
  const matches = issues.filter(
    (issue) =>
      issue.code === code &&
      issue.campaignId === locator.campaignId &&
      (locator.scenarioNumber === undefined || issue.scenarioNumber === locator.scenarioNumber) &&
      (locator.kind === undefined || issue.kind === locator.kind) &&
      (locator.index === undefined || issue.index === locator.index) &&
      (locator.field === undefined || issue.field === locator.field),
  );
  expect(matches.length).toBeGreaterThan(0);
  const [first] = matches;
  if (first === undefined) {
    throw new Error(`Expected issue ${code} for campaign ${locator.campaignId}`);
  }
  return first;
}

function expectNonEmptyField(issue: PresentationValidationIssue): void {
  expect(issue.field).toBeTruthy();
  expect(issue.field.length).toBeGreaterThan(0);
  expect(issue.message.length).toBeGreaterThan(0);
}

function validateFixture(fixture: ValidFixture): PresentationValidationIssue[] {
  return validatePresentation(
    fixture.campaignId,
    fixture.source,
    fixture.presentation,
    fixture.adapter,
  );
}

describe('validatePresentation with a valid fixture', () => {
  it('returns no issues and does not mutate source, presentation or adapter', () => {
    const fixture = makeValidFixture();
    const sourceSnapshot = JSON.stringify(fixture.source);
    const presentationSnapshot = JSON.stringify(fixture.presentation);
    const adapterSnapshot = JSON.stringify(fixture.adapter);

    const issues = validateFixture(fixture);

    expect(issues).toEqual([]);
    expect(JSON.stringify(fixture.source)).toBe(sourceSnapshot);
    expect(JSON.stringify(fixture.presentation)).toBe(presentationSnapshot);
    expect(JSON.stringify(fixture.adapter)).toBe(adapterSnapshot);
    expect(validateFixture(fixture)).toEqual([]);
  });

  it('accepts an explicit prose binding without an adapter handler id', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      binding: { kind: 'prose', id: 'prose-not-registered' },
    }));

    expect(
      validatePresentation(fixture.campaignId, fixture.source, presentation, fixture.adapter),
    ).toEqual([]);
  });
});

describe('validatePresentation structural difficulty mapping', () => {
  it('accepts a single both entry for a non-expertOnly source instruction', () => {
    const source = makeSource([
      {
        scenarioNumber: 2,
        setup: [sourceStep()],
        victory: [],
      },
    ]);
    const presentation: ScenarioPresentation = {
      scenarioNumbers: { scenario2: 2 },
      instructions: {
        2: {
          setup: [entry()],
          victory: [],
        },
      },
    };

    expect(validatePresentation('001', source, presentation, { bindings: {} })).toEqual([]);
  });

  it('accepts a single expert entry for an expertOnly source instruction', () => {
    const source = makeSource([
      {
        scenarioNumber: 2,
        setup: [sourceStep({ expertOnly: true })],
        victory: [],
      },
    ]);
    const presentation: ScenarioPresentation = {
      scenarioNumbers: { scenario2: 2 },
      instructions: {
        2: {
          setup: [entry({ difficulty: 'expert' })],
          victory: [],
        },
      },
    };

    expect(validatePresentation('001', source, presentation, { bindings: {} })).toEqual([]);
  });

  it('rejects an expertOnly source instruction presented with a both entry', () => {
    const source = makeSource([
      {
        scenarioNumber: 2,
        setup: [sourceStep({ expertOnly: true })],
        victory: [],
      },
    ]);
    const presentation: ScenarioPresentation = {
      scenarioNumbers: { scenario2: 2 },
      instructions: {
        2: {
          setup: [entry({ difficulty: 'both' })],
          victory: [],
        },
      },
    };

    const issues = validatePresentation('001', source, presentation, { bindings: {} });

    expect(issues.length).toBeGreaterThan(0);
    expect(
      issues.some(
        (issue) => issue.scenarioNumber === 2 && issue.kind === 'setup' && issue.index === 0,
      ),
    ).toBe(true);
  });

  it('rejects duplicate expert entries for an expertOnly source instruction', () => {
    const source = makeSource([
      {
        scenarioNumber: 2,
        setup: [sourceStep({ expertOnly: true })],
        victory: [],
      },
    ]);
    const presentation: ScenarioPresentation = {
      scenarioNumbers: { scenario2: 2 },
      instructions: {
        2: {
          setup: [entry({ difficulty: 'expert' }), entry({ difficulty: 'expert' })],
          victory: [],
        },
      },
    };

    const issues = validatePresentation('001', source, presentation, { bindings: {} });
    const issue = findIssue(issues, 'EXTRA_ENTRY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expectNonEmptyField(issue);
  });
});

describe('validatePresentation coverage and order rejection codes', () => {
  it('reports MISSING_ENTRY when a setup source instruction has no presentation entry', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) =>
      entries.filter((item) => !(item.kind === 'setup' && item.index === 0)),
    );

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_ENTRY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expectNonEmptyField(issue);
  });

  it('reports MISSING_ENTRY when an expertOnly victory source instruction has no presentation entry', () => {
    const fixture = makeValidFixture();
    const presentation = withVictory(fixture.presentation, 2, () => []);

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_ENTRY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'victory',
      index: 0,
    });

    expectNonEmptyField(issue);
  });

  it('reports EXTRA_ENTRY when a source instruction mixes both and expert entries', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) =>
      entries.flatMap((item) =>
        item.kind === 'setup' && item.index === 0
          ? [item, entry({ scenarioNumber: 2, kind: 'setup', index: 0, difficulty: 'expert' })]
          : [item],
      ),
    );

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'EXTRA_ENTRY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expectNonEmptyField(issue);
  });

  it('reports EXTRA_ENTRY when two both entries cover the same source instruction', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) =>
      entries.flatMap((item) =>
        item.kind === 'setup' && item.index === 0
          ? [item, entry({ scenarioNumber: 2, kind: 'setup', index: 0, difficulty: 'both' })]
          : [item],
      ),
    );

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'EXTRA_ENTRY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expectNonEmptyField(issue);
  });

  it('reports EXTRA_ENTRY for an entry whose scenarioNumber is not in the source', () => {
    const fixture = makeValidFixture();
    const presentation: ScenarioPresentation = {
      ...fixture.presentation,
      instructions: {
        ...fixture.presentation.instructions,
        99: {
          setup: [entry({ scenarioNumber: 99, kind: 'setup', index: 0, difficulty: 'both' })],
          victory: [],
        },
      },
    };

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'EXTRA_ENTRY', {
      campaignId: '001',
      scenarioNumber: 99,
      kind: 'setup',
      index: 0,
    });

    expectNonEmptyField(issue);
  });

  it('reports EXTRA_ENTRY for an entry whose index is out of range', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) => [
      ...entries,
      entry({ scenarioNumber: 2, kind: 'setup', index: 9, difficulty: 'both' }),
    ]);

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'EXTRA_ENTRY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 9,
    });

    expectNonEmptyField(issue);
  });

  it('reports OUT_OF_ORDER with field order when a split pair is reversed', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) => {
      const normal = entries.find((item) => item.index === 1 && item.difficulty === 'normal');
      const expert = entries.find((item) => item.index === 1 && item.difficulty === 'expert');
      if (normal === undefined || expert === undefined) {
        throw new Error('Expected the split pair entries in the valid fixture');
      }
      return entries.flatMap((item) => {
        if (item === normal) return [expert];
        if (item === expert) return [normal];
        return [item];
      });
    });

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'OUT_OF_ORDER', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 1,
    });

    expect(issue.field).toBe('order');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports MISSING_VARIANT with field difficulty when only the normal entry exists for a split source instruction', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) =>
      entries.filter(
        (item) => !(item.kind === 'setup' && item.index === 1 && item.difficulty === 'expert'),
      ),
    );

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_VARIANT', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 1,
    });

    expect(issue.field).toBe('difficulty');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports MISSING_VARIANT with field difficulty when only the expert entry exists for a split source instruction', () => {
    const fixture = makeValidFixture();
    const presentation = withSetup(fixture.presentation, 2, (entries) =>
      entries.filter(
        (item) => !(item.kind === 'setup' && item.index === 1 && item.difficulty === 'normal'),
      ),
    );

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_VARIANT', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 1,
    });

    expect(issue.field).toBe('difficulty');
    expect(issue.message.length).toBeGreaterThan(0);
  });
});

describe('validatePresentation copy rejection codes', () => {
  it('reports MISSING_COPY with field spanish for an instruction with empty Spanish copy', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: { ...current.copy, spanish: '' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_COPY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('spanish');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports MISSING_COPY with field english for an instruction with empty English copy', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: { ...current.copy, english: '' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_COPY', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('english');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports MISSING_COPY with field spanish for a summary line with empty Spanish copy', () => {
    const fixture = makeValidFixture();
    const presentation = withSummaries(fixture.presentation, 2, [
      summaryLine({ copy: copyOf('', 'Scenario 5: 1 threat token.') }),
    ]);

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'MISSING_COPY', {
      campaignId: '001',
      scenarioNumber: 2,
    });

    expect(issue.field).toBe('spanish');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports BANNED_GLOSSARY with field spanish for identidad variants in instruction copy', () => {
    const bannedTexts = [
      'Usa tu identidad para preparar el mazo.',
      'Usa tu identidad de Héroe para preparar el mazo.',
    ];

    for (const bannedText of bannedTexts) {
      const fixture = makeValidFixture();
      const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
        ...current,
        copy: { ...current.copy, spanish: bannedText },
      }));

      const issues = validatePresentation(
        fixture.campaignId,
        fixture.source,
        presentation,
        fixture.adapter,
      );
      const issue = findIssue(issues, 'BANNED_GLOSSARY', {
        campaignId: '001',
        scenarioNumber: 2,
        kind: 'setup',
        index: 0,
      });

      expect(issue.field).toBe('spanish');
      expect(issue.message.length).toBeGreaterThan(0);
    }
  });

  it('reports BANNED_GLOSSARY with field spanish for a summary line with a banned variant', () => {
    const fixture = makeValidFixture();
    const presentation = withSummaries(fixture.presentation, 2, [
      summaryLine({
        copy: copyOf(
          'Tu identidad de Héroe cambia el Escenario 5.',
          'Your hero identity changes Scenario 5.',
        ),
      }),
    ]);

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'BANNED_GLOSSARY', {
      campaignId: '001',
      scenarioNumber: 2,
    });

    expect(issue.field).toBe('spanish');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports INVALID_STYLE with field spanish for straight double quotes', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: { ...current.copy, spanish: 'Gira "la carta" para preparar el mazo.' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'INVALID_STYLE', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('spanish');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports INVALID_STYLE with field spanish for missing terminal punctuation', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: { ...current.copy, spanish: 'Prepara el mazo' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'INVALID_STYLE', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('spanish');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports UNKNOWN_TOKEN for an unknown token in Spanish copy', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: {
        ...current.copy,
        spanish: 'Coloca {unknown} fichas de Amenaza.',
      },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'UNKNOWN_TOKEN', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expectNonEmptyField(issue);
  });
});

describe('validatePresentation binding and source rejection codes', () => {
  it('reports INVALID_BINDING with field binding for an unregistered binding id', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      binding: { kind: 'counter', id: 'missing-handler' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'INVALID_BINDING', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('binding');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports INVALID_BINDING with field binding when the adapter handler kind differs', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      binding: { kind: 'counter', id: 's2-delay' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'INVALID_BINDING', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('binding');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports INVALID_BINDING with field binding for an unknown binding kind', () => {
    const fixture = makeValidFixture();
    const unknownKind = 'bogusKind' as unknown as BindingKind;
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      binding: { kind: unknownKind, id: 's2-delay-derived' },
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'INVALID_BINDING', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('binding');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports INVALID_BINDING with field binding when {per-player} has no perPlayerTotal binding', () => {
    const fixture = makeValidFixture();
    const presentation = updateSetupEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: copyOf('Coloca {per-player} fichas de Amenaza.', 'Place {per-player} threat tokens.'),
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'INVALID_BINDING', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'setup',
      index: 0,
    });

    expect(issue.field).toBe('binding');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports INVALID_BINDING with field binding for a summary line with a non recorded or derivedValue binding', () => {
    const fixture = makeValidFixture();
    const adapter: BindingRegistry = {
      bindings: {
        ...fixture.adapter.bindings,
        's2-counter': { kind: 'counter' },
      },
    };
    const presentation = withSummaries(fixture.presentation, 2, [
      summaryLine({ binding: { kind: 'counter', id: 's2-counter' } }),
    ]);

    const issues = validatePresentation(fixture.campaignId, fixture.source, presentation, adapter);
    const issue = findIssue(issues, 'INVALID_BINDING', {
      campaignId: '001',
      scenarioNumber: 2,
    });

    expect(issue.field).toBe('binding');
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('reports EXPERT_PHRASE for an expertOnly entry containing en modo Experto', () => {
    const fixture = makeValidFixture();
    const presentation = updateVictoryEntry(fixture.presentation, 0, (current) => ({
      ...current,
      copy: copyOf(
        'Derrota al Villano en modo Experto.',
        'Defeat the Villain in Expert mode.',
      ),
    }));

    const issues = validatePresentation(
      fixture.campaignId,
      fixture.source,
      presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'EXPERT_PHRASE', {
      campaignId: '001',
      scenarioNumber: 2,
      kind: 'victory',
      index: 0,
    });

    expectNonEmptyField(issue);
  });

  it('reports PLACEHOLDER_SOURCE with field placeholder for a placeholder source', () => {
    const fixture = makeValidFixture();
    const source: RulebookInstructionsSource = { ...fixture.source, placeholder: true };

    const issues = validatePresentation(
      fixture.campaignId,
      source,
      fixture.presentation,
      fixture.adapter,
    );
    const issue = findIssue(issues, 'PLACEHOLDER_SOURCE', { campaignId: '001' });

    expect(issue.field).toBe('placeholder');
    expect(issue.message.length).toBeGreaterThan(0);
  });
});
