import type { HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import { ASPECT_LABELS, isHeroAspect } from '../../run-lifecycle/domain/aspect-catalog';
import { ACTIVE_CAMPAIGN_IDS } from '../../campaign-registry/domain/campaign-ids';
import { MULTIASPECT_TAG } from '../../run-lifecycle/domain/hero-aspect-policy';

export const ACTIVE_THEME_CAMPAIGN_IDS: readonly string[] = ACTIVE_CAMPAIGN_IDS;

export type ThemeTarget =
  | { kind: 'campaign-selection' }
  | { kind: 'run-selection'; campaignId: string }
  | { kind: 'run-creation'; campaignId: string };

export interface CampaignThemeResolution {
  campaignId: string | null;
  dataCampaign: string | null;
  hasVisualSpec: boolean;
  watermark: boolean;
  themeName: 'neutral' | 'campaign';
}

const NEUTRAL_RESOLUTION: CampaignThemeResolution = Object.freeze({
  campaignId: null,
  dataCampaign: null,
  hasVisualSpec: false,
  watermark: false,
  themeName: 'neutral',
});

export function resolveCampaignTheme(target: ThemeTarget): CampaignThemeResolution {
  if (target.kind === 'campaign-selection') return NEUTRAL_RESOLUTION;

  if (ACTIVE_THEME_CAMPAIGN_IDS.includes(target.campaignId)) {
    return Object.freeze({
      campaignId: target.campaignId,
      dataCampaign: target.campaignId,
      hasVisualSpec: true,
      watermark: true,
      themeName: 'campaign',
    });
  }

  return NEUTRAL_RESOLUTION;
}

export function applyCampaignTheme(root: HTMLElement, target: ThemeTarget): void {
  const resolution = resolveCampaignTheme(target);

  if (resolution.dataCampaign === null) {
    root.removeAttribute('data-campaign');
  } else {
    root.dataset.campaign = resolution.dataCampaign;
  }

  root.dataset.theme = resolution.themeName;
  root.dataset.watermark = String(resolution.watermark);
}

export interface AspectVisual {
  value: HeroAspect | typeof MULTIASPECT_TAG.id;
  label: string;
  color: string;
  token: string;
}

export const ASPECT_VISUALS: Readonly<Record<HeroAspect, AspectVisual>> = Object.freeze({
  LEADERSHIP: Object.freeze({
    value: 'LEADERSHIP',
    label: ASPECT_LABELS.LEADERSHIP,
    color: '#1565C0',
    token: '--aspect-leadership',
  }),
  JUSTICE: Object.freeze({
    value: 'JUSTICE',
    label: ASPECT_LABELS.JUSTICE,
    color: '#F9A825',
    token: '--aspect-justice',
  }),
  AGGRESSION: Object.freeze({
    value: 'AGGRESSION',
    label: ASPECT_LABELS.AGGRESSION,
    color: '#C62828',
    token: '--aspect-aggression',
  }),
  PROTECTION: Object.freeze({
    value: 'PROTECTION',
    label: ASPECT_LABELS.PROTECTION,
    color: '#2E7D32',
    token: '--aspect-protection',
  }),
  POOL: Object.freeze({
    value: 'POOL',
    label: ASPECT_LABELS.POOL,
    color: '#E91E8C',
    token: '--aspect-pool',
  }),
});

export const MULTIASPECT_VISUAL: AspectVisual = Object.freeze({
  value: MULTIASPECT_TAG.id,
  label: MULTIASPECT_TAG.spanishName,
  color: '#7B1FA2',
  token: '--aspect-multiaspect',
});

export function getAspectVisual(value: string | undefined | null): AspectVisual | null {
  if (value === MULTIASPECT_TAG.id) return MULTIASPECT_VISUAL;
  if (!isHeroAspect(value)) return null;
  return ASPECT_VISUALS[value];
}
