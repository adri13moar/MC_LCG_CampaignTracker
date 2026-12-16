export type ShellView =
  | 'main-menu'
  | 'my-runs'
  | 'statistics'
  | 'backup'
  | 'campaign-selection'
  | 'run-selection'
  | 'run-creation'
  | 'run-detail';

export type TrailDestination = 'main-menu' | 'campaign-selection' | 'run-selection';

export interface TrailLevel {
  readonly label: string;
  readonly kind: 'root' | 'campaign' | 'view';
  readonly current: boolean;
  readonly destination?: TrailDestination;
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

type PendingLevel = Omit<TrailLevel, 'current' | 'destination'>;

interface PendingTrailEntry {
  readonly level: PendingLevel;
  readonly destination?: TrailDestination;
}

// Top-level views never nest under Campañas or a campaign.
const TOP_LEVEL_VIEW_LABELS: Partial<Record<ShellView, string>> = {
  'my-runs': MY_RUNS_LABEL,
  statistics: STATISTICS_LABEL,
  backup: BACKUP_LABEL,
};

export function buildTrail(input: TrailInput): TrailLevel[] {
  const { view, campaignName } = input;

  const entries: PendingTrailEntry[] = [
    { level: { label: ROOT_LABEL, kind: 'root' }, destination: 'main-menu' },
  ];

  const topLevelLabel = TOP_LEVEL_VIEW_LABELS[view];
  if (topLevelLabel !== undefined) {
    entries.push({ level: { label: topLevelLabel, kind: 'view' } });
  } else if (view !== 'main-menu') {
    entries.push({
      level: { label: CAMPAIGNS_LABEL, kind: 'view' },
      destination: 'campaign-selection',
    });

    const hasCampaignName = campaignName !== undefined && campaignName.trim() !== '';
    if (view !== 'campaign-selection' && hasCampaignName) {
      // The campaign is the active view when no deeper level follows it.
      entries.push({
        level: { label: campaignName, kind: view === 'run-selection' ? 'view' : 'campaign' },
        destination: 'run-selection',
      });
    }

    if (view === 'run-detail') {
      entries.push({ level: { label: RUN_DETAIL_LABEL, kind: 'view' } });
    } else if (view === 'run-creation') {
      entries.push({ level: { label: RUN_CREATION_LABEL, kind: 'view' } });
    }
  }

  return entries.map((entry, index) => {
    const current = index === entries.length - 1;
    return {
      ...entry.level,
      current,
      destination: current ? undefined : entry.destination,
    };
  });
}

export function trailAnnouncement(levels: readonly TrailLevel[]): string {
  return levels.map((level) => level.label).join(', ');
}
