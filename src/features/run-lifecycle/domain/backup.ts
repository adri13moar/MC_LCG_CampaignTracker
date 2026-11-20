import type { CampaignRun } from './campaign-run';
import { decodeBackup, encodeBackup, isValidRun, type DecodeFailure } from '../data/backup-codec';

export interface MergeResult {
  imported: number;
  ignored: number;
  discarded: number;
}

export interface ImportOutcome {
  result: MergeResult;
  error?: DecodeFailure;
}

function emptyResult(): MergeResult {
  return { imported: 0, ignored: 0, discarded: 0 };
}

export function mergeRuns(
  local: CampaignRun[],
  incoming: readonly unknown[],
  knownCampaignIds: readonly string[],
): { runs: CampaignRun[]; result: MergeResult } {
  const runs = local.map((run) => structuredClone(run));
  const localRunIds = new Set(local.map((run) => run.runId));
  const seenRunIds = new Set(localRunIds);
  const result = emptyResult();

  for (const incomingRun of incoming) {
    if (!isValidRun(incomingRun)) {
      result.discarded += 1;
      continue;
    }

    if (!knownCampaignIds.includes(incomingRun.campaignId)) {
      result.discarded += 1;
      continue;
    }

    if (seenRunIds.has(incomingRun.runId)) {
      if (localRunIds.has(incomingRun.runId)) {
        result.ignored += 1;
      } else {
        result.discarded += 1;
      }
      continue;
    }

    seenRunIds.add(incomingRun.runId);
    runs.push(structuredClone(incomingRun));
    result.imported += 1;
  }

  return { runs, result };
}

export function exportBackup(runs: CampaignRun[]): string {
  return encodeBackup(runs);
}

export function importBackup(
  localRuns: CampaignRun[],
  backupText: string,
  knownCampaignIds: readonly string[],
): { runs: CampaignRun[]; outcome: ImportOutcome } {
  const decoded = decodeBackup(backupText);
  if (!decoded.ok) {
    return { runs: localRuns, outcome: { result: emptyResult(), error: decoded.reason } };
  }

  const merged = mergeRuns(localRuns, decoded.envelope.runs, knownCampaignIds);
  return { runs: merged.runs, outcome: { result: merged.result } };
}
