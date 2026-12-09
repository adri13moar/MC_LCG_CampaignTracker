import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  pendingOsbornThresholds,
  randomOsbornTechCandidate,
  recordOsbornTech,
  removeOsbornTechAboveTrack,
} from './osborn-tech';

function run004() {
  return makeValidRun({ campaignId: '004', osbornTechAdded: [] });
}

describe('Osborn Tech thresholds and recording', () => {
  it('presents pending thresholds in ascending order and blocks later thresholds', () => {
    const run = run004();
    expect(pendingOsbornThresholds(run, 22)).toEqual([1, 13, 21]);
    expect(recordOsbornTech(run, 22, '1').ok).toBe(true);

    const first = recordOsbornTech(run, 22, '1');
    if (!first.ok) throw new Error('First threshold was not recorded');
    expect(pendingOsbornThresholds(first.run, 22)).toEqual([13, 21]);
    const second = recordOsbornTech(first.run, 22, '2');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.run.osbornTechAdded).toEqual(['1', '2']);
    expect(pendingOsbornThresholds(second.run, 22)).toEqual([21]);
  });

  it('allows deferral and re-recording after descending removal', () => {
    const run = run004();
    expect(run.osbornTechAdded).toEqual([]);
    const withCards = { ...run, osbornTechAdded: ['1', '2', '3'] };
    const removed = removeOsbornTechAboveTrack(withCards, 22, 12);
    expect(removed.osbornTechAdded).toEqual(['1']);
    expect(pendingOsbornThresholds(removed, 22)).toEqual([13, 21]);
    const recorded = recordOsbornTech(removed, 22, '4');
    expect(recorded.ok).toBe(true);
    if (recorded.ok) expect(recorded.run.osbornTechAdded).toEqual(['1', '4']);
  });

  it('removes trailing thresholds in descending order', () => {
    const run = { ...run004(), osbornTechAdded: ['1', '2', '3'] };
    expect(removeOsbornTechAboveTrack(run, 22, 5).osbornTechAdded).toEqual(['1']);
    expect(removeOsbornTechAboveTrack(run, 22, 0).osbornTechAdded).toEqual([]);
  });

  it('rolls uniformly from unrecorded attachments and permits rerolls without writes', () => {
    const run = { ...run004(), osbornTechAdded: ['1'] };
    const candidate = randomOsbornTechCandidate(run, () => 0.999);
    expect(candidate?.setNumber).toBe('6');
    const rerolled = randomOsbornTechCandidate(run, () => 0);
    expect(rerolled?.setNumber).toBe('2');
    expect(run.osbornTechAdded).toEqual(['1']);
  });

  it('rejects unknown, duplicate, missing-catalog and non-pending writes', () => {
    const run = run004();
    expect(recordOsbornTech(run, 0, '1')).toEqual({ ok: false, error: 'NO_OSBORN_THRESHOLD_PENDING' });
    expect(recordOsbornTech(run, 1, 'unknown')).toEqual({ ok: false, error: 'UNKNOWN_OSBORN_CARD' });
    expect(recordOsbornTech({ ...run, osbornTechAdded: ['1'] }, 1, '1')).toEqual({ ok: false, error: 'OSBORN_CARD_ALREADY_ADDED' });
    expect(recordOsbornTech(run, 1, '1', [])).toEqual({ ok: false, error: 'OSBORN_CATALOG_UNAVAILABLE' });
    expect(randomOsbornTechCandidate(run, () => 0, [])).toBeUndefined();
    expect(recordOsbornTech({ ...run, status: 'COMPLETED' }, 1, '1')).toEqual({ ok: false, error: 'RUN_NOT_IN_PROGRESS' });
  });

  it('preserves recorded attachments across terminal statuses', () => {
    const run = { ...run004(), osbornTechAdded: ['1', '2'], status: 'ABANDONED' as const };
    expect(run.osbornTechAdded).toEqual(['1', '2']);
    expect(pendingOsbornThresholds(run, 13)).toEqual([]);
  });
});
