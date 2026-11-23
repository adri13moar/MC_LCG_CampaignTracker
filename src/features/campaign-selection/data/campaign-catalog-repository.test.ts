import { describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from '../domain/campaign-catalog';
import { loadCatalog } from './campaign-catalog-repository';
import type { CampaignCatalogLoader } from './campaign-catalog-repository';

const EXPECTED_ACTIVE_IDS = ['001', '002', '003', '004', '005', '006', '007', '008', '010'];

function makeEntry(campaignId: string): CampaignCatalogEntry {
  return {
    campaignId,
    campaignSpanishName: `Test Campaign ${campaignId}`,
    coverUrl: `/campaigns/${campaignId}/cover.webp`,
  };
}

const SHUFFLED_ENTRIES: readonly CampaignCatalogEntry[] = [
  makeEntry('102'),
  makeEntry('003'),
  makeEntry('008'),
  makeEntry('101'),
  makeEntry('001'),
  makeEntry('006'),
  makeEntry('010'),
  makeEntry('004'),
  makeEntry('009'),
  makeEntry('002'),
  makeEntry('007'),
  makeEntry('005'),
];

function expectedActiveEntries(): CampaignCatalogEntry[] {
  return EXPECTED_ACTIVE_IDS.map(makeEntry);
}

const EXPECTED_STATIC_CAMPAIGN_NAMES: readonly (readonly [string, string])[] = [
  ['001', 'La Tiranía de Cráneo Rojo'],
  ['002', 'Los Más Buscados de la Galaxia'],
  ['003', 'La Sombra del Titán Loco'],
  ['004', 'Motivos Siniestros'],
  ['005', 'Génesis Mutante'],
  ['006', 'Próxima Evolución'],
  ['007', 'La Era de Apocalipsis'],
  ['008', 'Agentes de S.H.I.E.L.D.'],
  ['010', 'No temeré ningún mal'],
];

function expectedStaticEntries(): CampaignCatalogEntry[] {
  return EXPECTED_STATIC_CAMPAIGN_NAMES.map(([campaignId, campaignSpanishName]) => ({
    campaignId,
    campaignSpanishName,
    coverUrl: `/campaigns/${campaignId}/cover.webp`,
  }));
}

describe('loadCatalog with an injected loader', () => {
  it('returns validated, active-only entries ordered by campaignId ascending', async () => {
    const loader = vi.fn<CampaignCatalogLoader>(async () => SHUFFLED_ENTRIES);

    await expect(loadCatalog(loader)).resolves.toEqual(expectedActiveEntries());
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('rejects when an active entry has a description longer than 160 characters', async () => {
    const invalidEntry: CampaignCatalogEntry = {
      ...makeEntry('001'),
      description: 'a'.repeat(161),
    };
    const loader = vi.fn<CampaignCatalogLoader>(
      async () => [invalidEntry, ...SHUFFLED_ENTRIES] as const,
    );

    await expect(loadCatalog(loader)).rejects.toThrow(RangeError);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('propagates a loader rejection unchanged', async () => {
    const loader = vi.fn<CampaignCatalogLoader>().mockRejectedValueOnce(new Error('offline'));

    await expect(loadCatalog(loader)).rejects.toThrow('offline');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('succeeds on a second attempt after the first load fails', async () => {
    const loader = vi
      .fn<CampaignCatalogLoader>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(SHUFFLED_ENTRIES);

    await expect(loadCatalog(loader)).rejects.toThrow('offline');
    await expect(loadCatalog(loader)).resolves.toEqual(expectedActiveEntries());
    expect(loader).toHaveBeenCalledTimes(2);
  });
});

describe('loadCatalog with the static catalog', () => {
  it('loads the nine active static entries in catalog order', async () => {
    await expect(loadCatalog()).resolves.toStrictEqual(expectedStaticEntries());
  });
});
