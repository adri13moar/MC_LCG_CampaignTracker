import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';

export interface ExpertHealDeps {
  random(): number;
  heroLookup(heroeId: string): { heroePrintedHp: number } | undefined;
}

export interface ExpertHealSuccess {
  ok: true;
  run: CampaignRun;
  resultText: string;
}

export interface ExpertHealFailure {
  ok: false;
  message: string;
}

export type ExpertHealResult = ExpertHealSuccess | ExpertHealFailure;

export interface ExpertHealFieldOption {
  value: string;
  label: string;
}

export type ExpertHealField =
  | { key: string; kind: 'number'; label: string; initialValue?: string }
  | {
      key: string;
      kind: 'select';
      label: string;
      initialValue?: string;
      options: readonly ExpertHealFieldOption[];
    };

export type ExpertHealInput = Readonly<Record<string, string>>;

export interface ExpertHealPolicy {
  canHeal(run: CampaignRun, playerNumber: number, deps: ExpertHealDeps): boolean;
  explanation(run: CampaignRun, playerNumber: number, deps: ExpertHealDeps): string;
  fields?(run: CampaignRun, playerNumber: number, deps: ExpertHealDeps): readonly ExpertHealField[];
  heal(
    run: CampaignRun,
    playerNumber: number,
    deps: ExpertHealDeps,
    input?: ExpertHealInput,
  ): ExpertHealResult;
}
