export interface LocalMetadata {
  readonly lastBackupDate?: string;
  readonly persistenceRequested: boolean;
}

export const EMPTY_LOCAL_METADATA: LocalMetadata = Object.freeze({
  persistenceRequested: false,
});

export interface LocalMetadataRepository {
  read(): Promise<LocalMetadata>;
  recordLastBackup(date: string): Promise<void>;
  recordPersistenceRequest(): Promise<void>;
}

export class InMemoryLocalMetadataRepository implements LocalMetadataRepository {
  private metadata: LocalMetadata;

  constructor(initial: LocalMetadata = EMPTY_LOCAL_METADATA) {
    this.metadata = { ...initial };
  }

  async read(): Promise<LocalMetadata> {
    return { ...this.metadata };
  }

  async recordLastBackup(date: string): Promise<void> {
    this.metadata = { ...this.metadata, lastBackupDate: date };
  }

  async recordPersistenceRequest(): Promise<void> {
    this.metadata = { ...this.metadata, persistenceRequested: true };
  }
}
