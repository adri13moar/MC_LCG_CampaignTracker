import { describe, expect, it } from 'vitest';

import type { ActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';
import type {
  ScenarioRunBindingHandler,
  LocalizedCopy,
  PresentationAccessErrorCode,
  PresentationInstructionEntry,
  PresentationLayer,
  PresentationSummaryLine,
  RulebookInstructionsSource,
  RulebookScenarioSource,
  ScenarioInstructions,
  ScenarioPresentation,
  ScenarioRunBindingAdapter,
} from '../domain/presentation-types';
import {
  SCENARIO_RUN_REGISTRY,
  resolveScenarioPresentation,
  type ScenarioRunRegistration,
  type ScenarioRunRegistry,
  type ScenarioRunResolution,
} from './scenario-run-registry';
import {
  CAMPAIGN_001_RULEBOOK_INSTRUCTIONS,
  CAMPAIGN_001_SCENARIO_RUN_PRESENTATION,
} from '../../campaign-001/data/scenario-run-presentation';

type ReadyResolution = Extract<ScenarioRunResolution, { status: 'ready' }>;
type ErrorResolution = Extract<ScenarioRunResolution, { status: 'error' }>;

function copy(spanish: string, english: string): LocalizedCopy {
  return { spanish, english };
}

function makeAdapter(
  bindings: Readonly<Record<string, ScenarioRunBindingHandler>> = {},
): ScenarioRunBindingAdapter {
  return {
    bindings,
    hasElections: () => false,
    resolveSummaryLines: () => [],
  };
}

function makeSourceScenario(
  scenarioNumber: number,
  options: { setupCount?: number; victoryCount?: number } = {},
): RulebookScenarioSource {
  const setupCount = options.setupCount ?? 1;
  const victoryCount = options.victoryCount ?? 1;

  return {
    scenarioNumber,
    setup: Array.from({ length: setupCount }, (_, index) => ({
      textEnglish: index === 0 ? 'Set up.' : `Set up ${index + 1}.`,
      textSpanish: index === 0 ? 'Prepara.' : `Prepara ${index + 1}.`,
      expertOnly: false,
    })),
    victory: Array.from({ length: victoryCount }, (_, index) => ({
      textEnglish: index === 0 ? 'Win.' : `Win ${index + 1}.`,
      textSpanish: index === 0 ? 'Gana.' : `Gana ${index + 1}.`,
      expertOnly: false,
    })),
  };
}

function makeSource(
  campaignId: ActiveCampaignId,
  scenarios: readonly RulebookScenarioSource[],
): RulebookInstructionsSource {
  return { campaignId, placeholder: false, scenarios };
}

function setupEntry(
  scenarioNumber: number,
  overrides: Partial<PresentationInstructionEntry> = {},
): PresentationInstructionEntry {
  return {
    scenarioNumber,
    kind: 'setup',
    index: 0,
    difficulty: 'both',
    copy: copy('Prepara.', 'Set up.'),
    ...overrides,
  };
}

function victoryEntry(
  scenarioNumber: number,
  overrides: Partial<PresentationInstructionEntry> = {},
): PresentationInstructionEntry {
  return {
    scenarioNumber,
    kind: 'victory',
    index: 0,
    difficulty: 'both',
    copy: copy('Gana.', 'Win.'),
    ...overrides,
  };
}

function makeLayer(
  campaignId: ActiveCampaignId,
  source: RulebookInstructionsSource,
  presentation: ScenarioPresentation,
  adapter: ScenarioRunBindingAdapter = makeAdapter(),
): PresentationLayer {
  return { campaignId, source, presentation, adapter };
}

function registryWith(campaignId: string, layer: PresentationLayer): ScenarioRunRegistry {
  return { [campaignId]: { status: 'registered', layer } };
}

function makeCustomASummaries(): readonly PresentationSummaryLine[] {
  return [
    {
      id: 'summary-custom-a',
      copy: copy(
        'Registra el resultado del Escenario 1.',
        'Record the result of Scenario 1.',
      ),
      binding: { kind: 'recorded', id: 'summary-recorded' },
      targetScenarioNumber: 1,
    },
  ];
}

function makeCustomALayer(): PresentationLayer {
  const adapter = makeAdapter({
    'prose-setup': { kind: 'prose' },
    'summary-recorded': { kind: 'recorded', resolve: () => ({ id: 'summary-recorded' }) },
  });
  const presentation: ScenarioPresentation = {
    scenarioNumbers: { scenario1: 1, customA: 7 },
    instructions: {
      1: { setup: [setupEntry(1)], victory: [victoryEntry(1)] },
      7: {
        setup: [
          setupEntry(7, { index: 0, binding: { kind: 'prose', id: 'prose-setup' } }),
          setupEntry(7, { index: 1 }),
        ],
        victory: [victoryEntry(7)],
      },
    },
    summaries: { 7: makeCustomASummaries() },
  };
  return makeLayer(
    '002',
    makeSource('002', [makeSourceScenario(1), makeSourceScenario(7, { setupCount: 2 })]),
    presentation,
    adapter,
  );
}

function withCustomAPresentation(
  baseLayer: PresentationLayer,
  update: (scenarioInstructions: ScenarioInstructions) => ScenarioInstructions,
): PresentationLayer {
  return {
    ...baseLayer,
    presentation: {
      ...baseLayer.presentation,
      instructions: {
        ...baseLayer.presentation.instructions,
        7: update(baseLayer.presentation.instructions[7]),
      },
    },
  };
}

function expectReady(resolution: ScenarioRunResolution): ReadyResolution {
  expect(resolution.status).toBe('ready');
  if (resolution.status !== 'ready') {
    throw new Error(`Expected a ready resolution, received ${resolution.status}`);
  }
  return resolution;
}

function expectErrorCode(
  resolution: ScenarioRunResolution,
  code: PresentationAccessErrorCode,
): ErrorResolution {
  expect(resolution.status).toBe('error');
  if (resolution.status !== 'error') {
    throw new Error(`Expected an error resolution, received ${resolution.status}`);
  }
  expect(resolution.error.code).toBe(code);
  return resolution;
}

describe('resolveScenarioPresentation registration lookup', () => {
  it('returns not-migrated for an active campaign without a registration', () => {
    const resolution = resolveScenarioPresentation('002', 'scenario1', 'NORMAL');

    expect(resolution).toEqual({ status: 'not-migrated' });
  });

  it('returns not-migrated for an active campaign absent from an injected registry', () => {
    const resolution = resolveScenarioPresentation('002', 'scenario1', 'EXPERT', {});

    expect(resolution).toEqual({ status: 'not-migrated' });
  });

  it('registers placeholder campaigns 009 and 102 in the default registry', () => {
    expect(SCENARIO_RUN_REGISTRY['009']).toEqual({ status: 'placeholder' });
    expect(SCENARIO_RUN_REGISTRY['102']).toEqual({ status: 'placeholder' });
  });

  it('returns PLACEHOLDER_CAMPAIGN for placeholder campaigns in the default registry', () => {
    for (const campaignId of ['009', '102']) {
      const resolution = resolveScenarioPresentation(campaignId, 'scenario1', 'NORMAL');

      expectErrorCode(resolution, 'PLACEHOLDER_CAMPAIGN');
    }
  });

  it('returns PLACEHOLDER_CAMPAIGN for an explicit placeholder registry entry', () => {
    const placeholderEntry: ScenarioRunRegistration = { status: 'placeholder' };
    const registry: ScenarioRunRegistry = { '009': placeholderEntry };

    const resolution = resolveScenarioPresentation('009', 'scenario1', 'EXPERT', registry);

    expectErrorCode(resolution, 'PLACEHOLDER_CAMPAIGN');
  });

  it('returns UNKNOWN_CAMPAIGN for unknown campaign IDs', () => {
    for (const campaignId of ['999', 'abc']) {
      const resolution = resolveScenarioPresentation(campaignId, 'scenario1', 'NORMAL');

      expectErrorCode(resolution, 'UNKNOWN_CAMPAIGN');
    }
  });
});

describe('resolveScenarioPresentation registered fixtures', () => {
  it('resolves ready with the mapped scenario number, entries, summaries, adapter and difficulty', () => {
    const layer = makeCustomALayer();
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);
    const ready = expectReady(resolution);

    expect(ready.scenarioNumber).toBe(7);
    expect(ready.entries.setup).toEqual([
      setupEntry(7, { index: 0, binding: { kind: 'prose', id: 'prose-setup' } }),
      setupEntry(7, { index: 1 }),
    ]);
    expect(ready.entries.victory).toEqual([victoryEntry(7)]);
    expect(ready.entries.setup.every((entry) => entry.scenarioNumber === 7)).toBe(true);
    expect(ready.entries.victory.every((entry) => entry.scenarioNumber === 7)).toBe(true);
    expect(ready.summaries).toEqual(makeCustomASummaries());
    expect(ready.adapter).toBe(layer.adapter);
    expect(ready.difficulty).toBe('normal');
  });

  it('converts EXPERT difficulty to expert and maps another scenario key independently', () => {
    const layer = makeCustomALayer();
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'scenario1', 'EXPERT', registry);
    const ready = expectReady(resolution);

    expect(ready.scenarioNumber).toBe(1);
    expect(ready.entries.setup).toEqual([setupEntry(1)]);
    expect(ready.entries.victory).toEqual([victoryEntry(1)]);
    expect(ready.summaries).toEqual([]);
    expect(ready.adapter).toBe(layer.adapter);
    expect(ready.difficulty).toBe('expert');
  });

  it('returns UNMAPPED_SCENARIO for a scenario key absent from scenarioNumbers', () => {
    const layer = makeCustomALayer();
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'unknownKey', 'NORMAL', registry);

    expectErrorCode(resolution, 'UNMAPPED_SCENARIO');
  });

  it('returns MISSING_ENTRY when one source instruction has no presentation entry', () => {
    const baseLayer = makeCustomALayer();
    const layer = withCustomAPresentation(baseLayer, (scenarioInstructions) => ({
      setup: scenarioInstructions.setup.slice(0, 1),
      victory: scenarioInstructions.victory,
    }));
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);

    expectErrorCode(resolution, 'MISSING_ENTRY');
  });

  it('returns MISSING_ENTRY when the presentation omits a mapped scenario instruction set', () => {
    const baseLayer = makeCustomALayer();
    const layer: PresentationLayer = {
      ...baseLayer,
      presentation: {
        ...baseLayer.presentation,
        instructions: { 1: baseLayer.presentation.instructions[1] },
      },
    };
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);

    expectErrorCode(resolution, 'MISSING_ENTRY');
  });

  it('returns MISSING_ENTRY when the mapped scenario is absent from the source', () => {
    const presentation: ScenarioPresentation = {
      scenarioNumbers: { scenario1: 1, customA: 99 },
      instructions: {
        1: { setup: [setupEntry(1)], victory: [victoryEntry(1)] },
      },
    };
    const layer = makeLayer(
      '002',
      makeSource('002', [makeSourceScenario(1)]),
      presentation,
    );
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);

    expectErrorCode(resolution, 'MISSING_ENTRY');
  });

  it('returns INVALID_PRESENTATION for a banned glossary word in that scenario', () => {
    const baseLayer = makeCustomALayer();
    const layer = withCustomAPresentation(baseLayer, (scenarioInstructions) => ({
      setup: [
        scenarioInstructions.setup[0],
        setupEntry(7, {
          index: 1,
          copy: copy(
            'Usa tu identidad para preparar el escenario.',
            'Use your identity to set up the scenario.',
          ),
        }),
      ],
      victory: scenarioInstructions.victory,
    }));
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);

    expectErrorCode(resolution, 'INVALID_PRESENTATION');
  });

  it('returns INVALID_PRESENTATION for a missing copy in an entry of that scenario', () => {
    const baseLayer = makeCustomALayer();
    const layer = withCustomAPresentation(baseLayer, (scenarioInstructions) => ({
      setup: [
        scenarioInstructions.setup[0],
        setupEntry(7, {
          index: 1,
          copy: copy('', 'Set up the scenario.'),
        }),
      ],
      victory: scenarioInstructions.victory,
    }));
    const registry = registryWith('002', layer);

    const resolution = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);

    expectErrorCode(resolution, 'INVALID_PRESENTATION');
  });

  it('scopes validation issues to the affected scenario', () => {
    const baseLayer = makeCustomALayer();
    const layer = withCustomAPresentation(baseLayer, (scenarioInstructions) => ({
      setup: [
        scenarioInstructions.setup[0],
        setupEntry(7, {
          index: 1,
          copy: copy(
            'Usa tu identidad para preparar el escenario.',
            'Use your identity to set up the scenario.',
          ),
        }),
      ],
      victory: scenarioInstructions.victory,
    }));
    const registry = registryWith('002', layer);

    const validScenario = expectReady(
      resolveScenarioPresentation('002', 'scenario1', 'NORMAL', registry),
    );
    expect(validScenario.scenarioNumber).toBe(1);

    const invalidScenario = resolveScenarioPresentation('002', 'customA', 'NORMAL', registry);
    expectErrorCode(invalidScenario, 'INVALID_PRESENTATION');
  });
});

describe('resolveScenarioPresentation synthetic campaign 010 layer', () => {
  it('maps scenario1-scenario6 to scenario numbers 205-210 without a shared campaign branch', () => {
    const scenarioNumbers: Readonly<Record<string, number>> = {
      scenario1: 205,
      scenario2: 206,
      scenario3: 207,
      scenario4: 208,
      scenario5: 209,
      scenario6: 210,
    };
    const scenarioNumberList = [205, 206, 207, 208, 209, 210] as const;
    const instructions: Record<number, ScenarioInstructions> = {};
    for (const scenarioNumber of scenarioNumberList) {
      instructions[scenarioNumber] = {
        setup: [setupEntry(scenarioNumber)],
        victory: [],
      };
    }
    const layer = makeLayer(
      '010',
      makeSource(
        '010',
        scenarioNumberList.map((scenarioNumber) =>
          makeSourceScenario(scenarioNumber, { victoryCount: 0 }),
        ),
      ),
      { scenarioNumbers, instructions },
    );
    const registry: ScenarioRunRegistry = {
      '010': { status: 'registered', layer },
    };

    const first = expectReady(
      resolveScenarioPresentation('010', 'scenario1', 'NORMAL', registry),
    );
    expect(first.scenarioNumber).toBe(205);
    expect(first.entries.setup).toEqual([setupEntry(205)]);
    expect(first.entries.victory).toEqual([]);
    expect(first.summaries).toEqual([]);
    expect(first.adapter).toBe(layer.adapter);

    const last = expectReady(
      resolveScenarioPresentation('010', 'scenario6', 'EXPERT', registry),
    );
    expect(last.scenarioNumber).toBe(210);
    expect(last.entries.setup).toEqual([setupEntry(210)]);
    expect(last.entries.victory).toEqual([]);
    expect(last.difficulty).toBe('expert');
  });
});

describe('campaign 001 registration', () => {
  it('registers the campaign 001 presentation layer', () => {
    const registration = SCENARIO_RUN_REGISTRY['001'];
    expect(registration?.status).toBe('registered');
    if (registration === undefined || registration.status !== 'registered') {
      throw new Error('Expected a registered campaign 001 layer.');
    }
    expect(registration.layer.campaignId).toBe('001');
    expect(registration.layer.source).toEqual(CAMPAIGN_001_RULEBOOK_INSTRUCTIONS);
    expect(registration.layer.presentation).toEqual(CAMPAIGN_001_SCENARIO_RUN_PRESENTATION);
    expect(Object.keys(registration.layer.adapter.bindings).sort()).toEqual([
      'basic-upgrade',
      'campaign-victory-summary',
      'delay-counters',
      'delay-counters-derived',
      'delay-counters-per-player',
      'engaged-players-summary',
      'engaged-players',
      'experimental-weapons',
      'hero-mode',
      'hydra-prison',
      'removed-allies',
      'rescued-allies',
      'tech-upgrade',
    ].sort());
  });

  it('resolves campaign 001 scenario access', () => {
    const resolution = resolveScenarioPresentation('001', 'scenario1', 'NORMAL');
    expect(resolution.status).toBe('ready');
    if (resolution.status !== 'ready') {
      throw new Error('Expected a ready resolution.');
    }
    expect(resolution.scenarioNumber).toBe(1);
    expect(resolution.entries.setup).toEqual([]);
    expect(resolution.entries.victory).toHaveLength(3);
    expect(resolution.summaries).toEqual([]);
    expect(resolution.difficulty).toBe('normal');
  });
});
