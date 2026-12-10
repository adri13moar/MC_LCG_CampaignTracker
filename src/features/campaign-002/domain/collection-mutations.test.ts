import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  addArtifact,
  addCollectionCard,
  removeArtifact,
  removeCollectionCard,
  setPowerGemControl,
} from './collection';

function player(number: number, heroeName = 'Spider-Man'): PlayerData {
  return { playerNumber: number, ...makeValidNormalPlayer({ heroeName }) };
}

function run002(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '002',
    playerCount: 2,
    players: [player(1), player(2, 'Iron Man')],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 002 artifact mutations', () => {
  it('adds and removes an eligible artifact', () => {
    const added = addArtifact(run002(), '6');
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.run.galacticArtifacts).toEqual(['6']);

    const removed = removeArtifact(added.run, '6');
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.run.galacticArtifacts).toEqual([]);
  });

  it('rejects ineligible, unknown and duplicate artifacts', () => {
    expect(addArtifact(run002(), '1')).toEqual({
      ok: false,
      error: 'ARTIFACT_NOT_ELIGIBLE',
    });
    expect(addArtifact(run002(), '99')).toEqual({
      ok: false,
      error: 'ARTIFACT_NOT_ELIGIBLE',
    });

    const owned = run002();
    owned.galacticArtifacts = ['6'];
    expect(addArtifact(owned, '6')).toEqual({
      ok: false,
      error: 'ARTIFACT_ALREADY_PRESENT',
    });
    expect(removeArtifact(run002(), '7')).toEqual({
      ok: false,
      error: 'ARTIFACT_NOT_PRESENT',
    });
  });
});

describe('campaign 002 collection mutations', () => {
  it('adds a trimmed card and rejects blank entries', () => {
    const added = addCollectionCard(run002(), '  Carta A  ');
    expect(added.ok).toBe(true);
    if (added.ok) expect(added.run.cardsInCollection).toEqual(['Carta A']);

    expect(addCollectionCard(run002(), '   ')).toEqual({
      ok: false,
      error: 'INVALID_COLLECTION_ENTRY',
    });
  });

  it('removes a card by index and rejects an invalid index', () => {
    const run = run002();
    run.cardsInCollection = ['Carta A', 'Carta B'];

    const removed = removeCollectionCard(run, 0);
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.run.cardsInCollection).toEqual(['Carta B']);

    expect(removeCollectionCard(run, 5)).toEqual({
      ok: false,
      error: 'INVALID_COLLECTION_ENTRY',
    });
    expect(removeCollectionCard(run, 0.5)).toEqual({
      ok: false,
      error: 'INVALID_COLLECTION_ENTRY',
    });
  });
});

describe('campaign 002 power gem mutation', () => {
  it('assigns and clears the controlling hero', () => {
    const assigned = setPowerGemControl(run002(), 'Iron Man');
    expect(assigned.ok).toBe(true);
    if (assigned.ok) expect(assigned.run.hasPowerGemControl).toBe('Iron Man');

    const cleared = setPowerGemControl(run002(), null);
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.run.hasPowerGemControl).toBeNull();
  });

  it('rejects an unknown hero, a locked scenario and terminal runs', () => {
    expect(setPowerGemControl(run002(), 'Nadie')).toEqual({
      ok: false,
      error: 'UNKNOWN_HERO',
    });

    const locked = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT' },
      },
    });
    expect(setPowerGemControl(locked, 'Spider-Man')).toEqual({
      ok: false,
      error: 'POWER_GEM_NOT_EDITABLE',
    });
    expect(setPowerGemControl({ ...run002(), status: 'LOST' }, 'Spider-Man')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('rejects terminal runs for every collection mutation', () => {
    const terminal = { ...run002(), status: 'COMPLETED' } as CampaignRun;
    expect(addArtifact(terminal, '6')).toEqual({ ok: false, error: 'RUN_NOT_IN_PROGRESS' });
    expect(removeArtifact(terminal, '6')).toEqual({ ok: false, error: 'RUN_NOT_IN_PROGRESS' });
    expect(addCollectionCard(terminal, 'Carta')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
    expect(removeCollectionCard(terminal, 0)).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});
