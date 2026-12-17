import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  CAMPAIGN_003_FLAGS,
  campaign003FlagsForScenario,
  readCampaign003Flag,
  resetCampaign003Flags,
  setCampaign003Flag,
} from './flags';

function run003(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '003',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 003 narrative flags', () => {
  it('defines the nine flags with their scenario, field, label and order', () => {
    expect(CAMPAIGN_003_FLAGS).toEqual([
      { scenario: 'scenario1', field: 'hasCosmoBeenAdded', label: 'Cosmo añadido a la reserva' },
      {
        scenario: 'scenario1',
        field: 'hasSecurityBreachBeenAdded',
        label: 'Violación de seguridad añadida a la reserva',
      },
      { scenario: 'scenario2', field: 'hasShawarmaBeenAdded', label: 'Shawarma añadido a la reserva' },
      {
        scenario: 'scenario2',
        field: 'hasBlackSwanBeenAdded',
        label: 'Cisne Negro añadido a la reserva',
      },
      {
        scenario: 'scenario2',
        field: 'isAvengersTowerDamaged',
        label: 'Torre de los Vengadores dañada',
      },
      { scenario: 'scenario3', field: 'hasZapBeenAdded', label: 'Calambrazo añadido a la reserva' },
      {
        scenario: 'scenario3',
        field: 'isInfinityGauntlet1BCompleted',
        label: 'Las Gemas del Infinito 1B completado',
      },
      {
        scenario: 'scenario4',
        field: 'hasNornStoneBeenAdded',
        label: 'Piedra de las nornas añadida a la reserva',
      },
      { scenario: 'scenario4', field: 'hasOdinBeenAdded', label: 'Odín añadido a la reserva' },
    ]);
  });

  it('groups the flags by scenario and keeps scenario 5 empty', () => {
    expect(campaign003FlagsForScenario('scenario1')).toHaveLength(2);
    expect(campaign003FlagsForScenario('scenario2')).toHaveLength(3);
    expect(campaign003FlagsForScenario('scenario3')).toHaveLength(2);
    expect(campaign003FlagsForScenario('scenario4')).toHaveLength(2);
    expect(campaign003FlagsForScenario('scenario5')).toEqual([]);
    expect(campaign003FlagsForScenario('unknown')).toEqual([]);
  });

  it('reads an absent flag as false and an explicit value as stored', () => {
    expect(readCampaign003Flag({ status: 'CURRENT' }, 'hasCosmoBeenAdded')).toBe(false);
    expect(
      readCampaign003Flag({ status: 'CURRENT', hasCosmoBeenAdded: false }, 'hasCosmoBeenAdded'),
    ).toBe(false);
    expect(
      readCampaign003Flag({ status: 'CURRENT', hasCosmoBeenAdded: true }, 'hasCosmoBeenAdded'),
    ).toBe(true);
    expect(readCampaign003Flag(undefined, 'hasCosmoBeenAdded')).toBe(false);
  });

  it('toggles a flag while the scenario is current in an in-progress run', () => {
    const source = run003();
    const current = setCampaign003Flag(source, 'scenario1', 'hasCosmoBeenAdded', true);
    expect(current.ok).toBe(true);
    if (!current.ok) return;
    expect(current.run.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    expect(current.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(current.run).not.toBe(source);
    expect(source.scenarios.scenario1.hasCosmoBeenAdded).toBeUndefined();
  });

  it('rejects flag edits once the scenario is successful', () => {
    for (const value of [true, false]) {
      const successful = run003({
        scenarios: { ...run003().scenarios, scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: false } },
      });
      expect(setCampaign003Flag(successful, 'scenario1', 'hasCosmoBeenAdded', value)).toEqual({
        ok: false,
        error: 'FLAG_NOT_EDITABLE',
      });
    }
  });

  it('rejects flag edits in completed, abandoned and lost runs', () => {
    for (const status of ['COMPLETED', 'ABANDONED', 'LOST'] as const) {
      const currentScenarioRun = run003({
        status,
        endDate: '2026-12-10',
        scenarios: { ...run003().scenarios, scenario1: { status: 'CURRENT' } },
      });
      expect(setCampaign003Flag(currentScenarioRun, 'scenario1', 'hasCosmoBeenAdded', true)).toEqual({
        ok: false,
        error: 'FLAG_NOT_EDITABLE',
      });

      const successfulScenarioRun = run003({
        status,
        endDate: '2026-12-10',
        scenarios: { ...run003().scenarios, scenario1: { status: 'SUCCESSFUL' } },
      });
      expect(
        setCampaign003Flag(successfulScenarioRun, 'scenario1', 'hasCosmoBeenAdded', true),
      ).toEqual({
        ok: false,
        error: 'FLAG_NOT_EDITABLE',
      });
    }
  });

  it('rejects pending, failed, unknown and scenario 5 flags', () => {
    const pending = run003();
    expect(setCampaign003Flag(pending, 'scenario2', 'hasShawarmaBeenAdded', true)).toEqual({
      ok: false,
      error: 'FLAG_NOT_EDITABLE',
    });

    const failed = run003({
      scenarios: { ...run003().scenarios, scenario1: { status: 'FAILED', hasCosmoBeenAdded: true } },
    });
    expect(setCampaign003Flag(failed, 'scenario1', 'hasCosmoBeenAdded', false)).toEqual({
      ok: false,
      error: 'FLAG_NOT_EDITABLE',
    });

    expect(setCampaign003Flag(pending, 'scenario1', 'hasOdinBeenAdded', true)).toEqual({
      ok: false,
      error: 'UNKNOWN_FLAG',
    });
    expect(setCampaign003Flag(pending, 'scenario5', 'hasCosmoBeenAdded', true)).toEqual({
      ok: false,
      error: 'UNKNOWN_SCENARIO',
    });
    expect(setCampaign003Flag(pending, 'unknown', 'hasCosmoBeenAdded', true)).toEqual({
      ok: false,
      error: 'UNKNOWN_SCENARIO',
    });
  });

  it('keeps flags independent', () => {
    const result = setCampaign003Flag(run003(), 'scenario1', 'hasCosmoBeenAdded', true);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1.hasSecurityBreachBeenAdded).toBeUndefined();
  });

  it('resets only the scenario flags to explicit false', () => {
    const run = run003();
    run.scenarios.scenario1.hasCosmoBeenAdded = true;
    run.scenarios.scenario1.hasSecurityBreachBeenAdded = true;
    run.scenarios.scenario2.hasShawarmaBeenAdded = true;

    const next = structuredClone(run);
    resetCampaign003Flags(next, 'scenario1');

    expect(next.scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
    expect(next.scenarios.scenario1.hasSecurityBreachBeenAdded).toBe(false);
    expect(next.scenarios.scenario2.hasShawarmaBeenAdded).toBe(true);
    expect(run.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
  });
});
