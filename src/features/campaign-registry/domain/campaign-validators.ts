import { isValidAdditiveRunFields } from '../../campaign-001/domain/run-fields';
import { isValidCampaign002Fields } from '../../campaign-002/domain/validation';
import { isValidCampaign003Fields } from '../../campaign-003/domain/validation';
import { isValidCampaign004Fields } from '../../campaign-004/domain/validation';
import { isValidCampaign005Fields } from '../../campaign-005/domain/validation';
import { isValidCampaign006Fields } from '../../campaign-006/domain/validation';
import { isValidCampaign007Fields } from '../../campaign-007/domain/validation';
import { isValidCampaign008Fields } from '../../campaign-008/domain/validation';
import { isValidCampaign010Fields } from '../../campaign-010/domain/validation';
import { isActiveCampaignId } from './campaign-ids';
import type { ActiveCampaignId } from './campaign-ids';

export type CampaignFieldValidator = (value: unknown, playerCount: unknown) => boolean;

const VALIDATORS: Readonly<Record<ActiveCampaignId, CampaignFieldValidator>> = Object.freeze({
  '001': (value, playerCount) => isValidAdditiveRunFields(value, playerCount),
  '002': (value) => isValidCampaign002Fields(value),
  '003': (value) => isValidCampaign003Fields(value),
  '004': (value) => isValidCampaign004Fields(value),
  '005': (value) => isValidCampaign005Fields(value),
  '006': (value) => isValidCampaign006Fields(value),
  '007': (value) => isValidCampaign007Fields(value),
  '008': (value) => isValidCampaign008Fields(value),
  '010': (value) => isValidCampaign010Fields(value),
});

export function isValidCampaignRunFields(
  campaignId: string,
  value: unknown,
  playerCount: unknown,
): boolean {
  if (!isActiveCampaignId(campaignId)) return true;
  return VALIDATORS[campaignId](value, playerCount);
}
