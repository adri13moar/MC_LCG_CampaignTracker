export type ShellView =
  | 'main-menu'
  | 'my-runs'
  | 'statistics'
  | 'backup'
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
const BACKUP_LABEL = 'Copia de seguridad';
const CAMPAIGNS_LABEL = 'Campañas';
const RUN_DETAIL_LABEL = 'Partida';
const RUN_CREATION_LABEL = 'Nueva partida';

type PendingLevel = Omit<TrailLevel, 'current'>;

// Top-level views never nest under Campañas or a campaign.
const TOP_LEVEL_VIEW_LABELS: Partial<Record<ShellView, string>> = {
  'my-runs': MY_RUNS_LABEL,
  statistics: STATISTICS_LABEL,
  backup: BACKUP_LABEL,
};

export function buildTrail(input: TrailInput): TrailLevel[] {
  const { view, campaignName } = input;

  const topLevelLabel = TOP_LEVEL_VIEW_LABELS[view];
  if (topLevelLabel !== undefined) {
    return [
      { label: ROOT_LABEL, kind: 'root', current: false },
      { label: topLevelLabel, kind: 'view', current: true },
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
