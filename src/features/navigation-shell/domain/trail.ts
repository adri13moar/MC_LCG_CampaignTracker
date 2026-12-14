export type ShellView =
  | 'main-menu'
  | 'my-runs'
  | 'statistics'
  | 'campaign-selection'
  | 'run-selection'
  | 'run-creation'
  | 'run-detail';

export interface TrailLevel {
  readonly label: string;
  readonly kind: 'root' | 'campaign' | 'view';
  readonly current: boolean;
}

export interface TrailInput {
  readonly view: ShellView;
  readonly campaignName?: string;
}

const ROOT_LABEL = 'Inicio';
const MY_RUNS_LABEL = 'Mis partidas';
const STATISTICS_LABEL = 'Estadísticas';
const CAMPAIGNS_LABEL = 'Campañas';
const RUN_DETAIL_LABEL = 'Partida';
const RUN_CREATION_LABEL = 'Nueva partida';

type PendingLevel = Omit<TrailLevel, 'current'>;

export function buildTrail(input: TrailInput): TrailLevel[] {
  const { view, campaignName } = input;

  // My runs is a top-level view: it never nests under Campañas or a campaign.
  if (view === 'my-runs') {
    return [
      { label: ROOT_LABEL, kind: 'root', current: false },
      { label: MY_RUNS_LABEL, kind: 'view', current: true },
    ];
  }

  // Statistics is a top-level view: it never nests under Campañas or a campaign.
  if (view === 'statistics') {
    return [
      { label: ROOT_LABEL, kind: 'root', current: false },
      { label: STATISTICS_LABEL, kind: 'view', current: true },
    ];
  }

  const levels: PendingLevel[] = [{ label: ROOT_LABEL, kind: 'root' }];

  if (view !== 'main-menu') {
    levels.push({ label: CAMPAIGNS_LABEL, kind: 'view' });
  }

  const hasCampaignName = campaignName !== undefined && campaignName.trim() !== '';
  if (view !== 'main-menu' && view !== 'campaign-selection' && hasCampaignName) {
    // The campaign is the active view when no deeper level follows it.
    levels.push({
      label: campaignName,
      kind: view === 'run-selection' ? 'view' : 'campaign',
    });
  }

  if (view === 'run-detail') {
    levels.push({ label: RUN_DETAIL_LABEL, kind: 'view' });
  } else if (view === 'run-creation') {
    levels.push({ label: RUN_CREATION_LABEL, kind: 'view' });
  }

  return levels.map((level, index) => ({
    ...level,
    current: index === levels.length - 1,
  }));
}

export function trailAnnouncement(levels: readonly TrailLevel[]): string {
  return levels.map((level) => level.label).join(', ');
}
