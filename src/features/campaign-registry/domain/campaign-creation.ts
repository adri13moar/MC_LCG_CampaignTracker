import { isActiveCampaignId } from './campaign-ids';
import type { ActiveCampaignId } from './campaign-ids';

export interface CampaignCreationOptionChoice {
  value: string;
  label: string;
}

export interface CampaignCreationFieldDescriptor {
  key: string;
  dataField: string;
  label: string;
  defaultValue: string;
  choices: readonly CampaignCreationOptionChoice[];
}

const CREATION_FIELDS: Readonly<
  Record<ActiveCampaignId, readonly CampaignCreationFieldDescriptor[]>
> = Object.freeze({
  '001': [],
  '002': [],
  '003': [],
  '004': [],
  '005': [],
  '006': [],
  '007': [],
  '008': [],
  '010': [
    {
      key: 'villainMode',
      dataField: 'villain-mode',
      label: 'Modo de villano',
      defaultValue: 'ORDER',
      choices: [
        { value: 'ORDER', label: 'Orden reglamento' },
        { value: 'RANDOM', label: 'Aleatorio' },
      ],
    },
  ],
});

export function getCampaignCreationFields(
  campaignId: string,
): readonly CampaignCreationFieldDescriptor[] | undefined {
  if (!isActiveCampaignId(campaignId)) return undefined;
  return CREATION_FIELDS[campaignId];
}
