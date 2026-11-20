export interface TabSync {
  publish(): void;
  subscribe(listener: () => void): () => void;
  close(): void;
}

export const DEFAULT_TAB_SYNC_CHANNEL = 'mc-lcg-campaigntracker';

export function createTabSync(
  channelName: string = DEFAULT_TAB_SYNC_CHANNEL,
  factory: (name: string) => BroadcastChannel = (name) => new BroadcastChannel(name),
): TabSync {
  const channel = factory(channelName);
  const listeners = new Set<() => void>();

  const handleMessage = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  channel.addEventListener('message', handleMessage);

  return {
    publish(): void {
      channel.postMessage({ type: 'runs-changed' });
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    close(): void {
      channel.removeEventListener('message', handleMessage);
      listeners.clear();
      channel.close();
    },
  };
}
