import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { IndexedDbRunIdCounterStore } from './indexeddb-run-id-counter';
import { RunIdSequenceExhaustedError } from './run-id-counter';

const CAMPAIGN_ID = '001';
const HEROE_ID = 'SMPP';
const ASPECT = 'LEADERSHIP';

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-run-id-counter-${databaseCounter}`;
});

function createStore(name: string = databaseName): IndexedDbRunIdCounterStore {
  return new IndexedDbRunIdCounterStore({ indexedDb: indexedDB, name });
}

describe('IndexedDbRunIdCounterStore', () => {
  it('persists reserved sequences across separate store instances', async () => {
    const first = createStore();
    await expect(first.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(1);
    await expect(first.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(2);

    const second = createStore();
    await expect(second.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(3);
  });

  it('keeps independent counters per combination across separate store instances', async () => {
    const first = createStore();
    await expect(first.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(1);
    await expect(first.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(2);

    const second = createStore();
    await expect(second.reserve('001', 'CAPP', 'JUSTICE')).resolves.toBe(1);
    await expect(second.reserve('002', HEROE_ID, ASPECT)).resolves.toBe(1);
    await expect(second.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(3);
  });

  it('persists observed sequences and never decreases them', async () => {
    const first = createStore();
    await first.observe(['001-SMPP-LEADERSHIP-007']);
    await expect(first.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(8);

    const second = createStore();
    await second.observe(['001-SMPP-LEADERSHIP-002']);
    await expect(second.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(9);

    const third = createStore();
    await third.observe(['001-SMPP-LEADERSHIP-042']);
    await expect(third.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(43);
  });

  it('ignores uuid and non-canonical ids when observing', async () => {
    const store = createStore();
    await store.observe([
      '123e4567-e89b-12d3-a456-426614174000',
      '001-smpp-LEADERSHIP-007',
      '001-SMPP-UNKNOWN-004',
      'not-a-run-id',
    ]);

    await expect(store.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(1);
  });

  it('serializes concurrent reservations from separate instances', async () => {
    const first = createStore();
    const second = createStore();

    const results = await Promise.all([
      first.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT),
      second.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT),
    ]);

    expect(new Set(results).size).toBe(2);
    expect([...results].sort((a, b) => a - b)).toEqual([1, 2]);
    await expect(createStore().reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(3);
  });

  it('rejects with RunIdSequenceExhaustedError when the sequence is exhausted', async () => {
    const store = createStore();
    await store.observe(['001-SMPP-LEADERSHIP-998']);

    await expect(store.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).resolves.toBe(999);
    await expect(store.reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).rejects.toBeInstanceOf(
      RunIdSequenceExhaustedError,
    );
    await expect(createStore().reserve(CAMPAIGN_ID, HEROE_ID, ASPECT)).rejects.toBeInstanceOf(
      RunIdSequenceExhaustedError,
    );
  });
});
