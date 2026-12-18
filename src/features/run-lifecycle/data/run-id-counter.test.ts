import { describe, expect, it } from 'vitest';

import {
  InMemoryRunIdCounterStore,
  RunIdSequenceExhaustedError,
  collectObservedSequences,
  counterKey,
  type RunIdCounterStore,
} from './run-id-counter';

const CAMPAIGN_ID = '001';
const HEROE_ID = 'SMPP';
const ASPECT = 'LEADERSHIP';

function reserveLeadership(store: RunIdCounterStore): Promise<number> {
  return store.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT);
}

describe('RunIdSequenceExhaustedError', () => {
  it('is an Error subclass', () => {
    const error = new RunIdSequenceExhaustedError('sequence exhausted');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('sequence exhausted');
  });
});

describe('counterKey', () => {
  it('builds a key from campaign, hero and aspect', () => {
    expect(counterKey('001', 'SMPP', 'LEADERSHIP')).toBe('001-SMPP-LEADERSHIP');
  });

  it('builds a key with the MULTIASPECT run-id segment', () => {
    expect(counterKey('001', 'ADWA', 'MULTIASPECT')).toBe('001-ADWA-MULTIASPECT');
    expect(counterKey('001', 'SPWO', 'MULTIASPECT')).toBe('001-SPWO-MULTIASPECT');
  });
});

describe('collectObservedSequences', () => {
  it('groups observed sequences by campaign, hero and aspect combination', () => {
    const sequences = collectObservedSequences([
      '001-SMPP-LEADERSHIP-007',
      '001-SMPP-LEADERSHIP-003',
      '002-SMPP-LEADERSHIP-009',
    ]);

    expect(sequences.get('001-SMPP-LEADERSHIP')).toBe(7);
    expect(sequences.get('002-SMPP-LEADERSHIP')).toBe(9);
    expect(sequences.size).toBe(2);
  });

  it('groups MULTIASPECT run ids under the MULTIASPECT counter key', () => {
    const sequences = collectObservedSequences([
      '001-ADWA-MULTIASPECT-004',
      '001-ADWA-MULTIASPECT-011',
      '001-SPWO-MULTIASPECT-002',
      '001-SMPP-LEADERSHIP-005',
      '001-ADWA-MULTIASPECT-007',
    ]);

    expect(sequences.get('001-ADWA-MULTIASPECT')).toBe(11);
    expect(sequences.get('001-SPWO-MULTIASPECT')).toBe(2);
    expect(sequences.get('001-SMPP-LEADERSHIP')).toBe(5);
    expect(sequences.size).toBe(3);
  });

  it('ignores non-canonical MULTIASPECT ids', () => {
    const sequences = collectObservedSequences([
      '001-ADWA-multiaspect-004',
      '001-ADWA-MULTIASPECT-000',
      '001-ADWA-MULTIASPECT-abc',
    ]);

    expect(sequences.size).toBe(0);
  });
});

describe('InMemoryRunIdCounterStore', () => {
  it('implements the RunIdCounterStore contract', () => {
    const store: RunIdCounterStore = new InMemoryRunIdCounterStore();

    expect(store).toBeInstanceOf(InMemoryRunIdCounterStore);
    expect(typeof store.reserve).toBe('function');
    expect(typeof store.observe).toBe('function');
  });

  it('reserves sequence 1 and then 2 for a fresh combination', async () => {
    const store = new InMemoryRunIdCounterStore();

    await expect(reserveLeadership(store)).resolves.toBe(1);
    await expect(reserveLeadership(store)).resolves.toBe(2);
  });

  it('keeps independent counters per campaign, hero and aspect combination', async () => {
    const store = new InMemoryRunIdCounterStore();
    await reserveLeadership(store);
    await reserveLeadership(store);

    await expect(store.reserve('001', 'CAPP', 'JUSTICE')).resolves.toBe(1);
    await expect(store.reserve('002', 'SMPP', 'LEADERSHIP')).resolves.toBe(1);
    await expect(store.reserve('001', 'SMPP', 'AGGRESSION')).resolves.toBe(1);
    await expect(store.reserve('001', 'SMPP', 'PROTECTION')).resolves.toBe(1);
    await expect(store.reserve('001', 'SMPP', 'POOL')).resolves.toBe(1);
    await expect(reserveLeadership(store)).resolves.toBe(3);
  });

  it('reserves the MULTIASPECT counter independently from single-aspect counters', async () => {
    const store = new InMemoryRunIdCounterStore();

    await expect(store.reserve('001', 'ADWA', 'MULTIASPECT')).resolves.toBe(1);
    await expect(store.reserve('001', 'ADWA', 'MULTIASPECT')).resolves.toBe(2);
    await expect(store.reserve('001', 'SPWO', 'MULTIASPECT')).resolves.toBe(1);
    await expect(store.reserve('001', 'ADWA', 'LEADERSHIP')).resolves.toBe(1);
    await expect(store.reserve('001', 'SPWO', 'JUSTICE')).resolves.toBe(1);
    await expect(store.reserve('001', 'ADWA', 'MULTIASPECT')).resolves.toBe(3);
  });

  it('continues from a sequence seeded through the constructor', async () => {
    const store = new InMemoryRunIdCounterStore({ '001-SMPP-LEADERSHIP': 41 });

    await expect(reserveLeadership(store)).resolves.toBe(42);
    await expect(reserveLeadership(store)).resolves.toBe(43);
  });

  it('continues from a MULTIASPECT sequence seeded through the constructor', async () => {
    const store = new InMemoryRunIdCounterStore({ '001-ADWA-MULTIASPECT': 41 });

    await expect(store.reserve('001', 'ADWA', 'MULTIASPECT')).resolves.toBe(42);
    await expect(store.reserve('001', 'ADWA', 'LEADERSHIP')).resolves.toBe(1);
  });

  it('keeps constructor seeds independent per combination', async () => {
    const store = new InMemoryRunIdCounterStore({ '001-SMPP-LEADERSHIP': 41 });

    await expect(store.reserve('001', 'CAPP', 'JUSTICE')).resolves.toBe(1);
    await expect(reserveLeadership(store)).resolves.toBe(42);
  });

  it('rejects with RunIdSequenceExhaustedError when the stored sequence is 999', async () => {
    const store = new InMemoryRunIdCounterStore({ '001-SMPP-LEADERSHIP': 999 });

    await expect(reserveLeadership(store)).rejects.toBeInstanceOf(RunIdSequenceExhaustedError);
  });

  it('does not consume or corrupt the counter when a reservation at 999 fails', async () => {
    const store = new InMemoryRunIdCounterStore({ '001-SMPP-LEADERSHIP': 998 });

    await expect(reserveLeadership(store)).resolves.toBe(999);
    await expect(reserveLeadership(store)).rejects.toBeInstanceOf(RunIdSequenceExhaustedError);
    await expect(reserveLeadership(store)).rejects.toBeInstanceOf(RunIdSequenceExhaustedError);
  });

  it('raises a fresh counter to the highest observed sequence', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe(['001-SMPP-LEADERSHIP-007']);

    await expect(reserveLeadership(store)).resolves.toBe(8);
  });

  it('observes MULTIASPECT run ids and raises the matching counters', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe(['001-ADWA-MULTIASPECT-007', '001-SPWO-MULTIASPECT-012']);

    await expect(store.reserve('001', 'ADWA', 'MULTIASPECT')).resolves.toBe(8);
    await expect(store.reserve('001', 'SPWO', 'MULTIASPECT')).resolves.toBe(13);
    await expect(reserveLeadership(store)).resolves.toBe(1);
  });

  it('never decreases a counter when observing a lower sequence', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe(['001-SMPP-LEADERSHIP-010']);

    expect(await reserveLeadership(store)).toBe(11);
    await store.observe(['001-SMPP-LEADERSHIP-002']);
    await expect(reserveLeadership(store)).resolves.toBe(12);
  });

  it('takes the highest sequence when observing several run ids at once', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe([
      '001-SMPP-LEADERSHIP-003',
      '001-SMPP-LEADERSHIP-042',
      '001-SMPP-LEADERSHIP-007',
    ]);

    await expect(reserveLeadership(store)).resolves.toBe(43);
  });

  it('ignores uuid and non-canonical ids when observing', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe([
      '123e4567-e89b-12d3-a456-426614174000',
      '001-smpp-LEADERSHIP-007',
      '001-SMPP-UNKNOWN-004',
      '001-SMPP-LEADERSHIP-000',
      '001-SMPP-LEADERSHIP-abc',
      'not-a-run-id',
    ]);

    await expect(reserveLeadership(store)).resolves.toBe(1);
  });

  it('ignores observed ids that belong to other combinations', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe(['001-SMPP-LEADERSHIP-007']);

    await expect(store.reserve('001', 'CAPP', 'JUSTICE')).resolves.toBe(1);
    await expect(store.reserve('002', 'SMPP', 'LEADERSHIP')).resolves.toBe(1);
    await expect(store.reserve('001', 'SMPP', 'AGGRESSION')).resolves.toBe(1);
    await expect(store.reserve('001', 'ADWA', 'MULTIASPECT')).resolves.toBe(1);
  });

  it('treats an empty observation list as a no-op', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe([]);

    await expect(reserveLeadership(store)).resolves.toBe(1);
  });

  it('raises an already reserved counter when a higher sequence is observed', async () => {
    const store = new InMemoryRunIdCounterStore();
    await expect(reserveLeadership(store)).resolves.toBe(1);
    await store.observe(['001-SMPP-LEADERSHIP-020']);

    await expect(reserveLeadership(store)).resolves.toBe(21);
  });

  it('rejects with RunIdSequenceExhaustedError after observing the maximum sequence', async () => {
    const store = new InMemoryRunIdCounterStore();
    await store.observe(['001-SMPP-LEADERSHIP-999']);

    await expect(reserveLeadership(store)).rejects.toBeInstanceOf(RunIdSequenceExhaustedError);
  });
});
