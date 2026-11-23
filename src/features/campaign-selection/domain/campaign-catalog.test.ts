import { describe, expect, it } from 'vitest';

import {
  ACTIVE_CAMPAIGN_IDS,
  MAX_CAMPAIGN_DESCRIPTION_LENGTH,
  filterActiveCampaigns,
  isActiveCampaignId,
  normalizeCampaignDescription,
  orderCampaignCatalog,
  validateCampaignCatalogEntry,
} from './campaign-catalog';
import type { CampaignCatalogEntry } from './campaign-catalog';

const EXPECTED_ACTIVE_IDS = ['001', '002', '003', '004', '005', '006', '007', '008', '010'];

const DEFINED_IDS = [
  '001',
  '002',
  '003',
  '004',
  '005',
  '006',
  '007',
  '008',
  '009',
  '010',
  '101',
  '102',
];

const SHUFFLED_IDS = [
  '102',
  '003',
  '008',
  '101',
  '001',
  '006',
  '010',
  '004',
  '009',
  '002',
  '007',
  '005',
];

function makeEntry(campaignId: string): CampaignCatalogEntry {
  return {
    campaignId,
    campaignSpanishName: `Test Campaign ${campaignId}`,
    coverUrl: `/campaigns/${campaignId}/cover.webp`,
  };
}

function entriesFor(ids: readonly string[]): CampaignCatalogEntry[] {
  return ids.map(makeEntry);
}

function idsOf(entries: readonly CampaignCatalogEntry[]): string[] {
  return entries.map((entry) => entry.campaignId);
}

describe('campaign catalog active scope and ordering', () => {
  it('filters a shuffled defined catalog down to the active ids in ascending order', () => {
    expect(ACTIVE_CAMPAIGN_IDS).toEqual(EXPECTED_ACTIVE_IDS);

    for (const id of DEFINED_IDS) {
      expect(isActiveCampaignId(id)).toBe(EXPECTED_ACTIVE_IDS.includes(id));
    }

    const entries = entriesFor(SHUFFLED_IDS);
    expect(idsOf(entries)).toEqual(SHUFFLED_IDS);

    expect(idsOf(filterActiveCampaigns(entries))).toEqual(EXPECTED_ACTIVE_IDS);
    expect(idsOf(entries)).toEqual(SHUFFLED_IDS);
  });

  it('sorts shuffled active entries by campaignId ascending without mutating the input', () => {
    const activeIds = SHUFFLED_IDS.filter((id) => isActiveCampaignId(id));
    const entries = entriesFor(activeIds);
    const originalIds = idsOf(entries);

    const ordered = orderCampaignCatalog(entries);

    expect(idsOf(ordered)).toEqual(EXPECTED_ACTIVE_IDS);
    expect(idsOf(entries)).toEqual(originalIds);
    expect(ordered).not.toBe(entries);
  });
});

describe('campaign catalog optional description', () => {
  it('uses a 160-character maximum', () => {
    expect(MAX_CAMPAIGN_DESCRIPTION_LENGTH).toBe(160);
  });

  it('omits undefined, empty, and whitespace-only descriptions', () => {
    expect(normalizeCampaignDescription(undefined)).toBeUndefined();
    expect(normalizeCampaignDescription('')).toBeUndefined();
    expect(normalizeCampaignDescription('   \t\n  ')).toBeUndefined();
  });

  it('trims a non-empty description within the limit', () => {
    expect(normalizeCampaignDescription('  Short campaign description  ')).toBe(
      'Short campaign description',
    );
    expect(normalizeCampaignDescription(`  ${'a'.repeat(160)}  `)).toBe('a'.repeat(160));
  });

  it('rejects descriptions longer than 160 characters after trimming', () => {
    expect(() => normalizeCampaignDescription('a'.repeat(161))).toThrow(RangeError);
    expect(() => normalizeCampaignDescription(` ${'a'.repeat(161)} `)).toThrow(RangeError);
  });

  it('accepts a valid entry with no description or a description at the limit', () => {
    const entry = makeEntry('001');

    expect(validateCampaignCatalogEntry(entry)).toBeUndefined();
    expect(
      validateCampaignCatalogEntry({ ...entry, description: 'a'.repeat(160) }),
    ).toBeUndefined();
  });

  it('rejects an entry whose description exceeds 160 characters', () => {
    const entry = {
      ...makeEntry('001'),
      description: 'a'.repeat(161),
    };

    expect(() => validateCampaignCatalogEntry(entry)).toThrow(RangeError);
  });
});
