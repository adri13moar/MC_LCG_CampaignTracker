#!/usr/bin/env node
/**
 * Build and verify the generated campaign artefacts from
 * `specs/campaigns/campaign-index.json`:
 *
 *   - the campaign map table in `specs/campaigns/README.md`;
 *   - the implementation coverage table in `specs/campaigns/README.md`;
 *   - the `## Implementation status` section of every campaign `spec.md`.
 *
 * Usage:
 *   node scripts/build-campaign-index.mjs          # rewrite generated blocks
 *   node scripts/build-campaign-index.mjs --check  # fail if a block is stale
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SPECS_DIR = join(ROOT, 'specs/campaigns')
const MANIFEST_PATH = join(SPECS_DIR, 'campaign-index.json')
const README_PATH = join(SPECS_DIR, 'README.md')

const BEGIN_MAP = '<!-- BEGIN GENERATED: campaign-map -->'
const END_MAP = '<!-- END GENERATED: campaign-map -->'
const BEGIN_COVERAGE = '<!-- BEGIN GENERATED: implementation-coverage -->'
const END_COVERAGE = '<!-- END GENERATED: implementation-coverage -->'
const BEGIN_STATUS = '<!-- BEGIN GENERATED: implementation-status -->'
const END_STATUS = '<!-- END GENERATED: implementation-status -->'
const STATUS_HEADING = '## Implementation status'

const STATUSES = new Set(['active', 'out-of-scope', 'blocked'])
const IMPLEMENTATIONS = new Set(['none', 'partial', 'complete'])

export function loadManifest() {
  return JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
}

export function validateManifest(manifest) {
  const errors = []
  if (manifest.schemaVersion !== 1) {
    errors.push(`campaign-index.json: unsupported schemaVersion ${manifest.schemaVersion}`)
  }
  if (!Array.isArray(manifest.campaigns) || manifest.campaigns.length === 0) {
    errors.push('campaign-index.json: campaigns must be a non-empty array')
    return errors
  }

  const ids = new Set()
  const outOfScopeIds = manifest.campaigns
    .filter((entry) => entry.status === 'out-of-scope')
    .map((entry) => entry.campaignId)

  for (const [index, entry] of manifest.campaigns.entries()) {
    const label = `campaigns[${index}]`
    if (!/^[0-9]{3}$/.test(entry.campaignId ?? '')) {
      errors.push(`${label}: campaignId must be a three-digit string`)
    } else if (ids.has(entry.campaignId)) {
      errors.push(`${label}: duplicate campaignId ${entry.campaignId}`)
    } else {
      ids.add(entry.campaignId)
    }

    for (const key of ['specFolder', 'sourceDataFolder']) {
      if (typeof entry[key] !== 'string' || entry[key].length === 0) {
        errors.push(`${label}: ${key} must be a non-empty string`)
      }
    }
    if (entry.specFolder && !entry.specFolder.startsWith(`${entry.campaignId}-`)) {
      errors.push(`${label}: specFolder must start with "${entry.campaignId}-"`)
    }
    if (entry.specFolder && !existsSync(join(SPECS_DIR, entry.specFolder))) {
      errors.push(`${label}: spec folder does not exist: specs/campaigns/${entry.specFolder}`)
    }
    if (
      entry.sourceDataFolder &&
      !existsSync(join(ROOT, '.sources/data/campaigns', entry.sourceDataFolder))
    ) {
      errors.push(
        `${label}: source data folder does not exist: .sources/data/campaigns/${entry.sourceDataFolder}`,
      )
    }

    if (!STATUSES.has(entry.status)) {
      errors.push(`${label}: invalid status "${entry.status}"`)
    }
    if (!IMPLEMENTATIONS.has(entry.implementation)) {
      errors.push(`${label}: invalid implementation "${entry.implementation}"`)
    }
    if (!Array.isArray(entry.implementedBy)) {
      errors.push(`${label}: implementedBy must be an array`)
    } else {
      for (const feature of entry.implementedBy) {
        if (!existsSync(join(ROOT, 'specs', feature, 'spec.md'))) {
          errors.push(`${label}: implementedBy feature not found: specs/${feature}/spec.md`)
        }
      }
      if (entry.implementation !== 'none' && entry.implementedBy.length === 0) {
        errors.push(`${label}: implementedBy is required when implementation is not "none"`)
      }
    }
    if (!Array.isArray(entry.pendingVerification)) {
      errors.push(`${label}: pendingVerification must be an array`)
    }
    if (!Array.isArray(entry.decisions) || entry.decisions.some((id) => !/^D-[0-9]{2,3}$/.test(id))) {
      errors.push(`${label}: decisions must be an array of D-NN identifiers`)
    }
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(entry.lastReviewed ?? '')) {
      errors.push(`${label}: lastReviewed must be YYYY-MM-DD`)
    }

    if (entry.status === 'out-of-scope' && outOfScopeIds.length < 2) {
      errors.push(`${label}: out-of-scope status expects a grouped counterpart`)
    }
  }

  const knownIds = new Set(manifest.campaigns.map((entry) => entry.campaignId))
  for (const folder of readCampaignFolders()) {
    const id = folder.slice(0, 3)
    if (!knownIds.has(id)) {
      errors.push(`campaign folder is missing from the manifest: specs/campaigns/${folder}`)
    }
  }

  return errors
}

function readCampaignFolders() {
  return existsSync(SPECS_DIR)
    ? readdirSync(SPECS_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /^[0-9]{3}-/.test(entry.name))
        .map((entry) => entry.name)
    : []
}

function statusLabel(entry, outOfScopeIds) {
  if (entry.status === 'active') return 'Active'
  if (entry.status === 'blocked') return 'Blocked by source availability'
  const others = outOfScopeIds.filter((id) => id !== entry.campaignId)
  return `Out of scope, grouped with ${others.map((id) => `\`${id}\``).join(', ')}`
}

function implementationLabel(entry) {
  if (entry.implementation === 'none') return 'Not implemented'
  const features = entry.implementedBy.map((id) => `\`${id}\``).join(', ')
  const prefix = entry.implementation === 'complete' ? 'Complete' : 'Partial'
  return `${prefix} (${features})`
}

export function renderCampaignMap(manifest) {
  const outOfScopeIds = manifest.campaigns
    .filter((entry) => entry.status === 'out-of-scope')
    .map((entry) => entry.campaignId)

  const lines = [
    BEGIN_MAP,
    '| Campaign ID | Spec folder | Source data folder | Status | Implementation |',
    '|---|---|---|---|---|',
  ]
  for (const entry of manifest.campaigns) {
    lines.push(
      `| \`${entry.campaignId}\` | [\`${entry.specFolder}/\`](./${entry.specFolder}/) | \`.sources/data/campaigns/${entry.sourceDataFolder}/\` | ${statusLabel(entry, outOfScopeIds)} | ${implementationLabel(entry)} |`,
    )
  }
  lines.push(END_MAP)
  return lines.join('\n')
}

export function renderCoverageTable(manifest) {
  const lines = [
    BEGIN_COVERAGE,
    '| Campaign | Implementation | Implemented by | Pending verification |',
    '|---|---|---|---|',
  ]
  for (const entry of manifest.campaigns) {
    const implementedBy =
      entry.implementedBy.length > 0
        ? entry.implementedBy.map((id) => `\`${id}\``).join(', ')
        : '—'
    const pending =
      entry.pendingVerification.length > 0
        ? entry.pendingVerification.join('; ')
        : '—'
    lines.push(
      `| \`${entry.campaignId}\` | ${implementationLabel(entry)} | ${implementedBy} | ${pending} |`,
    )
  }
  lines.push(END_COVERAGE)
  return lines.join('\n')
}

export function renderImplementationStatus(entry) {
  const implementedBy =
    entry.implementedBy.length > 0
      ? entry.implementedBy.map((id) => `\`${id}\``).join(', ')
      : '—'
  const pending =
    entry.pendingVerification.length > 0 ? entry.pendingVerification.join('; ') : '—'
  return [
    BEGIN_STATUS,
    '| Field | Value |',
    '|---|---|',
    `| Implementation | ${implementationLabel(entry)} |`,
    `| Implemented by | ${implementedBy} |`,
    `| Pending verification | ${pending} |`,
    `| Last reviewed | ${entry.lastReviewed} |`,
    END_STATUS,
  ].join('\n')
}

export function replaceGeneratedBlock(readme, block, begin, end) {
  const start = readme.indexOf(begin)
  const stop = readme.indexOf(end)
  if (start === -1 || stop === -1 || stop < start) {
    throw new Error(`README is missing the generated markers \`${begin}\` / \`${end}\``)
  }
  return `${readme.slice(0, start)}${block}${readme.slice(stop + end.length)}`
}

export function applyImplementationStatus(readme, entry) {
  const block = renderImplementationStatus(entry)
  const start = readme.indexOf(BEGIN_STATUS)
  if (start !== -1) {
    return replaceGeneratedBlock(readme, block, BEGIN_STATUS, END_STATUS)
  }
  if (readme.includes(STATUS_HEADING)) {
    throw new Error(
      `${entry.specFolder}/spec.md has "${STATUS_HEADING}" without generated markers`,
    )
  }
  return `${readme.replace(/\s+$/, '')}\n\n${STATUS_HEADING}\n\n${block}\n`
}

function updateFile(path, expected, check, label) {
  const current = readFileSync(path, 'utf8')
  if (current === expected) return true
  if (check) {
    console.error(`spec:index — ${label} is stale. Run \`npm run spec:index\` and commit the result.`)
    return false
  }
  writeFileSync(path, expected)
  console.log(`spec:index — updated ${label}.`)
  return true
}

function main() {
  const check = process.argv.includes('--check')
  const manifest = loadManifest()
  const errors = validateManifest(manifest)
  if (errors.length > 0) {
    console.error('spec:index — campaign-index.json is invalid:\n')
    for (const error of errors) console.error(`  - ${error}`)
    process.exit(1)
  }

  let ok = true
  let readme = readFileSync(README_PATH, 'utf8')
  readme = replaceGeneratedBlock(readme, renderCampaignMap(manifest), BEGIN_MAP, END_MAP)
  readme = replaceGeneratedBlock(
    readme,
    renderCoverageTable(manifest),
    BEGIN_COVERAGE,
    END_COVERAGE,
  )
  ok = updateFile(README_PATH, readme, check, 'specs/campaigns/README.md') && ok

  for (const entry of manifest.campaigns) {
    const specPath = join(SPECS_DIR, entry.specFolder, 'spec.md')
    if (!existsSync(specPath)) {
      console.error(`spec:index — missing campaign spec: specs/campaigns/${entry.specFolder}/spec.md`)
      ok = false
      continue
    }
    const current = readFileSync(specPath, 'utf8')
    const expected = applyImplementationStatus(current, entry)
    ok =
      updateFile(
        specPath,
        expected,
        check,
        `specs/campaigns/${entry.specFolder}/spec.md implementation status`,
      ) && ok
  }

  if (ok) {
    console.log(
      `spec:index — generated artefacts are up to date (${manifest.campaigns.length} campaigns).`,
    )
    process.exit(0)
  }
  process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
