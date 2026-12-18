import { describe, expect, it } from 'vitest';

import type { HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import {
  ACTIVE_THEME_CAMPAIGN_IDS,
  ASPECT_VISUALS,
  MULTIASPECT_VISUAL,
  applyCampaignTheme,
  getAspectVisual,
  resolveCampaignTheme,
} from './campaign-theme';
import type { AspectVisual, CampaignThemeResolution } from './campaign-theme';

const NEUTRAL_RESOLUTION: CampaignThemeResolution = {
  campaignId: null,
  dataCampaign: null,
  hasVisualSpec: false,
  watermark: false,
  themeName: 'neutral',
};

function themedResolution(campaignId: string): CampaignThemeResolution {
  return {
    campaignId,
    dataCampaign: campaignId,
    hasVisualSpec: true,
    watermark: true,
    themeName: 'campaign',
  };
}

const EXPECTED_ASPECT_VISUALS: Readonly<Record<HeroAspect, Omit<AspectVisual, 'value'>>> = {
  LEADERSHIP: { label: 'Liderazgo', color: '#1565C0', token: '--aspect-leadership' },
  JUSTICE: { label: 'Justicia', color: '#F9A825', token: '--aspect-justice' },
  AGGRESSION: { label: 'Agresividad', color: '#C62828', token: '--aspect-aggression' },
  PROTECTION: { label: 'Protección', color: '#2E7D32', token: '--aspect-protection' },
  POOL: { label: 'Masacrismo', color: '#E91E8C', token: '--aspect-pool' },
};

const NO_ASPECT_VALUES: readonly (readonly [string, string | undefined | null])[] = [
  ['undefined', undefined],
  ['null', null],
  ['an empty string', ''],
  ['an unknown value', 'MYSTERY'],
  ['a lowercase value', 'leadership'],
];

describe('resolveCampaignTheme', () => {
  it('pins the active campaign scope to 001-008 and 010', () => {
    expect(ACTIVE_THEME_CAMPAIGN_IDS).toEqual([
      '001',
      '002',
      '003',
      '004',
      '005',
      '006',
      '007',
      '008',
      '010',
    ]);
  });

  it('resolves the campaign selection target to the neutral theme', () => {
    expect(resolveCampaignTheme({ kind: 'campaign-selection' })).toEqual(NEUTRAL_RESOLUTION);
  });

  it('resolves each active campaign run selection to its own themed identity', () => {
    for (const campaignId of ACTIVE_THEME_CAMPAIGN_IDS) {
      expect(resolveCampaignTheme({ kind: 'run-selection', campaignId })).toEqual(
        themedResolution(campaignId),
      );
    }
  });

  it.each(['101', '999', '', '009', '102', 'unknown'])(
    'falls back to the neutral theme for a run selection with campaign id %j',
    (campaignId) => {
      expect(resolveCampaignTheme({ kind: 'run-selection', campaignId })).toEqual(
        NEUTRAL_RESOLUTION,
      );
    },
  );
});

describe('applyCampaignTheme', () => {
  it('sets campaign, theme and watermark attributes for a themed run selection', () => {
    const root = document.createElement('div');

    applyCampaignTheme(root, { kind: 'run-selection', campaignId: '003' });

    expect(root.dataset.campaign).toBe('003');
    expect(root.dataset.theme).toBe('campaign');
    expect(root.dataset.watermark).toBe('true');
  });

  it('clears the campaign attribute and disables the watermark for a neutral target', () => {
    const root = document.createElement('div');
    root.dataset.campaign = '003';

    applyCampaignTheme(root, { kind: 'campaign-selection' });

    expect(root.dataset.campaign).toBeUndefined();
    expect(root.dataset.theme).toBe('neutral');
    expect(root.dataset.watermark).toBe('false');
  });

  it('overwrites a previous themed state when a neutral target is applied', () => {
    const root = document.createElement('div');

    applyCampaignTheme(root, { kind: 'run-selection', campaignId: '001' });
    expect(root.dataset.campaign).toBe('001');

    applyCampaignTheme(root, { kind: 'run-selection', campaignId: '101' });

    expect(root.dataset.campaign).toBeUndefined();
    expect(root.dataset.theme).toBe('neutral');
    expect(root.dataset.watermark).toBe('false');
  });

  it('overwrites a previous themed state when another active campaign is applied', () => {
    const root = document.createElement('div');

    applyCampaignTheme(root, { kind: 'run-selection', campaignId: '001' });
    applyCampaignTheme(root, { kind: 'run-selection', campaignId: '010' });

    expect(root.dataset.campaign).toBe('010');
    expect(root.dataset.theme).toBe('campaign');
    expect(root.dataset.watermark).toBe('true');
  });
});

describe('aspect visuals', () => {
  it('maps every official aspect to its Spanish label, color and CSS token', () => {
    expect(Object.keys(ASPECT_VISUALS).sort()).toEqual(
      Object.keys(EXPECTED_ASPECT_VISUALS).sort(),
    );

    for (const [value, expected] of Object.entries(EXPECTED_ASPECT_VISUALS)) {
      expect(ASPECT_VISUALS[value as HeroAspect]).toEqual({ value, ...expected });
    }
  });

  it.each(Object.keys(EXPECTED_ASPECT_VISUALS))(
    'returns the registered visual object for %s',
    (value) => {
      expect(getAspectVisual(value)).toBe(ASPECT_VISUALS[value as HeroAspect]);
    },
  );

  it.each(NO_ASPECT_VALUES)('returns no visual for %s (no chip)', (_description, value) => {
    expect(getAspectVisual(value)).toBeNull();
  });

  it('exposes the multiaspect visual with its Spanish label, purple color and token', () => {
    expect(MULTIASPECT_VISUAL).toEqual({
      value: 'MULTIASPECT',
      label: 'Multiaspecto',
      color: '#7B1FA2',
      token: '--aspect-multiaspect',
    });
  });

  it('returns the registered multiaspect visual for MULTIASPECT', () => {
    expect(getAspectVisual('MULTIASPECT')).toBe(MULTIASPECT_VISUAL);
  });
});
