import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { abandonRun, changeStatus, createRun, deleteRun, duplicateRun } from '../domain/lifecycle';
import {
  DUPLICATE_RUN_ID,
  EXPORTED_AT,
  KNOWN_CAMPAIGN_IDS,
  NEW_RUN_ID,
  TODAY,
  makeValidCreateInput,
  makeValidRun,
} from '../domain/test-fixtures';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { notifyingRunRepository } from './notifying-run-repository';
import { createTabSync } from './tab-sync';
import { encodeBackup } from '../domain/backup-codec';
import { confirmImportAction, previewImportAction } from '../ui/backup-actions';
import type { CampaignRun } from '../domain/campaign-run';
import type { RunRepository } from './run-repository';
import type { TabSync } from './tab-sync';

type FakeListener = (event: { data: unknown }) => void;

interface FakeChannel {
  name: string;
  onmessage: FakeListener | null;
  postMessage(message: unknown): void;
  close(): void;
  addEventListener(type: string, listener: FakeListener): void;
  removeEventListener(type: string, listener: FakeListener): void;
}

interface ChannelHarness {
  factory: (name: string) => BroadcastChannel;
  channels: FakeChannel[];
}

function createChannelHarness(): ChannelHarness {
  const channels: FakeChannel[] = [];
  const listenersByChannel = new Map<FakeChannel, Map<string, FakeListener[]>>();
  const factory = (name: string): BroadcastChannel => {
    const listeners = new Map<string, FakeListener[]>();
    const channel: FakeChannel = {
      name,
      onmessage: null,
      postMessage(message: unknown) {
        const event = { data: message };
        for (const other of channels) {
          if (other !== channel && other.name === name) {
            other.onmessage?.(event);
            const otherListeners = listenersByChannel.get(other)?.get('message') ?? [];
            for (const listener of otherListeners) listener(event);
          }
        }
      },
      close() {
        const index = channels.indexOf(channel);
        if (index >= 0) channels.splice(index, 1);
      },
      addEventListener(type: string, listener: FakeListener) {
        const current = listeners.get(type) ?? [];
        current.push(listener);
        listeners.set(type, current);
      },
      removeEventListener(type: string, listener: FakeListener) {
        listeners.set(type, (listeners.get(type) ?? []).filter((candidate) => candidate !== listener));
      },
    };
    channels.push(channel);
    listenersByChannel.set(channel, listeners);
    return channel as unknown as BroadcastChannel;
  };
  return { factory, channels };
}

function createTabPair(channelName: string, factory: (name: string) => BroadcastChannel): [TabSync, TabSync] {
  return [createTabSync(channelName, factory), createTabSync(channelName, factory)];
}

let channelName: string;
let counter = 0;

beforeEach(() => {
  counter += 1;
  channelName = `mc-lcg-sync-${counter}`;
});

describe('tab synchronization (SC-006)', () => {
  it('publishes to other tabs on the same channel and not to the sender', () => {
    const { factory } = createChannelHarness();
    const [sender, receiver] = createTabPair(channelName, factory);
    const senderListener = vi.fn();
    const receiverListener = vi.fn();
    sender.subscribe(senderListener);
    receiver.subscribe(receiverListener);

    sender.publish();

    expect(receiverListener).toHaveBeenCalledTimes(1);
    expect(senderListener).not.toHaveBeenCalled();
    sender.close();
    receiver.close();
  });

  it('allows a subscription to be removed', () => {
    const { factory } = createChannelHarness();
    const [sender, receiver] = createTabPair(channelName, factory);
    const listener = vi.fn();
    const unsubscribe = receiver.subscribe(listener);

    unsubscribe();
    sender.publish();

    expect(listener).not.toHaveBeenCalled();
    sender.close();
    receiver.close();
  });

  it('notifying repository publishes after successful mutations but not after reads', async () => {
    const { factory } = createChannelHarness();
    const [, tabSync] = createTabPair(channelName, factory);
    const publishSpy = vi.spyOn(tabSync, 'publish');
    const inner = new InMemoryRunRepository();
    const repository = notifyingRunRepository(inner, tabSync);
    const run = makeValidCreateInput();
    const counters = new InMemoryRunIdCounterStore();

    await repository.get('missing');
    await repository.getAll();
    expect(publishSpy).not.toHaveBeenCalled();

    const created = await createRun(repository, run, { today: TODAY, counters });
    expect(created.runId).toBe(NEW_RUN_ID);
    expect(publishSpy).toHaveBeenCalledTimes(1);
    await repository.delete(created.runId);
    expect(publishSpy).toHaveBeenCalledTimes(2);
    tabSync.close();
  });

  it('propagates creation, duplication, abandonment, status change, deletion and import to other tabs', async () => {
    const { factory } = createChannelHarness();
    const syncs = [
      createTabSync(channelName, factory),
      createTabSync(channelName, factory),
      createTabSync(channelName, factory),
    ];
    const inner = new InMemoryRunRepository();
    const repositories = syncs.map((sync) => notifyingRunRepository(inner, sync));
    const remoteListeners = [vi.fn(), vi.fn()];
    syncs[1].subscribe(remoteListeners[0]);
    syncs[2].subscribe(remoteListeners[1]);

    const assertOtherTabsNotified = () => {
      expect(remoteListeners[0]).toHaveBeenCalledTimes(1);
      expect(remoteListeners[1]).toHaveBeenCalledTimes(1);
      remoteListeners[0].mockClear();
      remoteListeners[1].mockClear();
    };

    const counters = new InMemoryRunIdCounterStore();
    const created = await createRun(repositories[0], makeValidCreateInput(), { today: TODAY, counters });
    expect(created.runId).toBe(NEW_RUN_ID);
    assertOtherTabsNotified();
    await expect(repositories[1].get(created.runId)).resolves.toEqual(created);

    const duplicated = await duplicateRun(repositories[0], created, { today: TODAY, counters });
    expect(duplicated.runId).toBe(DUPLICATE_RUN_ID);
    assertOtherTabsNotified();
    await expect(repositories[2].get(duplicated.runId)).resolves.toEqual(duplicated);

    const abandoned = await abandonRun(repositories[0], created, TODAY);
    assertOtherTabsNotified();
    await expect(repositories[1].get(abandoned.runId)).resolves.toMatchObject({ status: 'ABANDONED', endDate: TODAY });

    const reopened = await changeStatus(repositories[0], abandoned, 'IN_PROGRESS', TODAY);
    assertOtherTabsNotified();
    await expect(repositories[2].get(reopened.runId)).resolves.toMatchObject({
      status: 'IN_PROGRESS',
      endDate: null,
    });

    await deleteRun(repositories[0], duplicated.runId);
    assertOtherTabsNotified();
    await expect(repositories[1].get(duplicated.runId)).resolves.toBeUndefined();

    const importedRun: CampaignRun = {
      ...created,
      runId: '001-CAPP-JUSTICE-001',
      players: [{ ...created.players[0], heroeId: 'CAPP', heroeName: 'Captain America', aspects: ['JUSTICE'] }],
    };
    const backup = encodeBackup([importedRun], EXPORTED_AT);
    const notify = vi.fn();
    const importDeps = {
      repository: repositories[0],
      knownCampaignIds: KNOWN_CAMPAIGN_IDS,
      counters,
      notify,
    };

    const previewed = await previewImportAction(importDeps, backup);
    expect(previewed.error).toBeUndefined();
    expect(previewed.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(remoteListeners[0]).not.toHaveBeenCalled();
    expect(remoteListeners[1]).not.toHaveBeenCalled();

    const confirmed = await confirmImportAction(importDeps, backup);
    expect(confirmed.error).toBeUndefined();
    expect(confirmed.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(notify).toHaveBeenCalledWith(
      'Importación completada: 1 importadas, 0 ignoradas y 0 descartadas.',
    );
    assertOtherTabsNotified();
    await expect(repositories[2].get(importedRun.runId)).resolves.toEqual(importedRun);

    for (const sync of syncs) sync.close();
  });

  it('propagates a campaign 008 evidence mutation to other tabs', async () => {
    const { factory } = createChannelHarness();
    const syncs = [createTabSync(channelName, factory), createTabSync(channelName, factory)];
    const inner = new InMemoryRunRepository();
    const repositories = syncs.map((sync) => notifyingRunRepository(inner, sync));
    const listener = vi.fn();
    syncs[1].subscribe(listener);
    const counters = new InMemoryRunIdCounterStore();

    const created = await createRun(
      repositories[0],
      makeValidCreateInput({
        campaignId: '008',
        scenarioKeys: ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'],
      }),
      { today: TODAY, counters },
    );
    expect(listener).toHaveBeenCalledTimes(1);
    listener.mockClear();

    const mutated: CampaignRun = {
      ...created,
      revealedEvidenceScenarios1To4: { 1: 'EVD-002', 2: null, 3: null, 4: null },
    };
    await repositories[0].put(mutated);
    expect(listener).toHaveBeenCalledTimes(1);
    await expect(repositories[1].get(created.runId)).resolves.toMatchObject({
      revealedEvidenceScenarios1To4: { 1: 'EVD-002', 2: null, 3: null, 4: null },
    });

    for (const sync of syncs) sync.close();
  });

  it('assigns distinct canonical ids when two tabs create for the same combination concurrently', async () => {
    const { factory } = createChannelHarness();
    const [firstSync, secondSync] = createTabPair(channelName, factory);
    const inner = new InMemoryRunRepository();
    const firstRepository = notifyingRunRepository(inner, firstSync);
    const secondRepository = notifyingRunRepository(inner, secondSync);
    const counters = new InMemoryRunIdCounterStore();

    const [first, second] = await Promise.all([
      createRun(firstRepository, makeValidCreateInput(), { today: TODAY, counters }),
      createRun(secondRepository, makeValidCreateInput(), { today: TODAY, counters }),
    ]);

    expect([first.runId, second.runId].sort()).toEqual([NEW_RUN_ID, DUPLICATE_RUN_ID]);
    await expect(inner.getAll()).resolves.toHaveLength(2);
    firstSync.close();
    secondSync.close();
  });

  it('does not publish tab notifications when a mutation fails', async () => {
    const { factory } = createChannelHarness();
    const [, tabSync] = createTabPair(channelName, factory);
    const publishSpy = vi.spyOn(tabSync, 'publish');
    const failingInner: RunRepository = {
      get: async () => undefined,
      getAll: async () => [],
      put: async () => {
        throw new Error('storage full');
      },
      delete: async () => undefined,
    };
    const repository = notifyingRunRepository(failingInner, tabSync);

    await expect(repository.put(makeValidRun())).rejects.toThrow('storage full');
    expect(publishSpy).not.toHaveBeenCalled();
    tabSync.close();
  });
});
