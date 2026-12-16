import { describe, expect, it } from 'vitest';

import { getCampaignCreationFields } from './campaign-creation';
import { ACTIVE_CAMPAIGN_IDS } from './campaign-ids';

describe('campaign creation fields registry', () => {
  it.each(ACTIVE_CAMPAIGN_IDS)(
    'resolves a creation field list for campaign %s',
    (campaignId) => {
      const fields = getCampaignCreationFields(campaignId);
      expect(fields).toBeDefined();
      expect(Array.isArray(fields)).toBe(true);
    },
  );

  it('declares the villain mode option for campaign 010', () => {
    const fields = getCampaignCreationFields('010');
    expect(fields).toHaveLength(1);
    expect(fields?.[0]).toEqual({
      key: 'villainMode',
      dataField: 'villain-mode',
      label: 'Modo de villano',
      defaultValue: 'ORDER',
      choices: [
        { value: 'ORDER', label: 'Orden reglamento' },
        { value: 'RANDOM', label: 'Aleatorio' },
      ],
    });
  });

  it('returns an empty list for campaigns without creation options', () => {
    expect(getCampaignCreationFields('001')).toEqual([]);
    expect(getCampaignCreationFields('004')).toEqual([]);
  });

  it('returns undefined for inactive or unknown campaign ids', () => {
    expect(getCampaignCreationFields('009')).toBeUndefined();
    expect(getCampaignCreationFields('unknown')).toBeUndefined();
  });
});
