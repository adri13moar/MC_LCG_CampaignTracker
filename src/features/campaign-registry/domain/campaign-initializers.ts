import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { initializeCampaign007Run } from '../../campaign-007/domain/creation';
import { initializeCampaign008Run } from '../../campaign-008/domain/creation';
import { initializeCampaign010Run } from '../../campaign-010/domain/creation';
import { isActiveCampaignId } from './campaign-ids';
import type { ActiveCampaignId } from './campaign-ids';

export interface CampaignInitializationContext {
  random?: () => number;
  campaignOptions?: Readonly<Record<string, string>>;
}

type CampaignInitializer = (
  run: CampaignRun,
  context: CampaignInitializationContext,
) => CampaignRun;

const IDENTITY_INITIALIZER: CampaignInitializer = (run) => run;

const INITIALIZERS: Readonly<Record<ActiveCampaignId, CampaignInitializer>> = Object.freeze({
  '001': IDENTITY_INITIALIZER,
  '002': IDENTITY_INITIALIZER,
  '003': IDENTITY_INITIALIZER,
  '004': IDENTITY_INITIALIZER,
  '005': IDENTITY_INITIALIZER,
  '006': IDENTITY_INITIALIZER,
  '007': (run, context) => initializeCampaign007Run(run, context.random),
  '008': (run, context) => initializeCampaign008Run(run, context.random),
  '010': (run, context) =>
    initializeCampaign010Run(
      run,
      context.campaignOptions?.villainMode === 'RANDOM' ? 'RANDOM' : 'ORDER',
    ),
});

export function initializeCampaignRun(
  campaignId: string,
  run: CampaignRun,
  context: CampaignInitializationContext,
): CampaignRun {
  if (!isActiveCampaignId(campaignId)) {
    throw new Error(`Unsupported campaign id: ${campaignId}.`);
  }
  return INITIALIZERS[campaignId](run, context);
}
