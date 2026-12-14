#!/usr/bin/env node
/**
 * lint:specs — structural checks for the specification tree.
 *
 * Enforces the rules that keep `specs/` navigable and authoritative:
 *
 *   - the campaign manifest and the campaign folders agree;
 *   - every normative campaign document declares a `spec-meta` block;
 *   - campaign documents keep their required section skeleton;
 *   - campaign specs expose the generated implementation status;
 *   - repository paths referenced by normative documents exist;
 *   - normative documents carry no `file.md:NN` line-number citations;
 *   - `[NEEDS CLARIFICATION]` only survives in out-of-scope or blocked scopes;
 *   - every decision declared in the manifest is registered in a decision log.
 *
 * Usage:
 *   node scripts/check-specs.mjs
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, normalize, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadManifest, validateManifest } from './build-campaign-index.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SPECS_DIR = join(ROOT, 'specs')
const CAMPAIGNS_DIR = join(SPECS_DIR, 'campaigns')

const CAMPAIGN_DOCS = ['spec', 'data_spec', 'visual_spec']

const REQUIRED_SECTIONS = {
  spec: [
    '## 1. Context',
    '## 2. Needs',
    '## 3. Requirements',
    '## 4. Rules and Constraints',
    '## 5. Closure',
  ],
  data_spec: [
    '## 1. Context',
    '## 2. Needs',
    '## 3. Requirements',
    '## 4. Rules and Constraints',
    '## 5. Closure',
  ],
  visual_spec: [
    '## 1. Context',
    '## 2. Visual Identity',
    '## 3. Design Tokens',
    '## 4. Layout and Components',
    '## 5. Closure',
  ],
}

const FEATURE_SPEC_SECTIONS = [
  '## 1. Context and objective',
  '## 2. Needs',
  '## 3. User scenarios and testing',
  '## 4. Functional requirements',
  '## 5. Key entities',
  '## 6. Success criteria',
  '## 7. Assumptions',
  '## 8. Dependencies',
  '## 9. Out of scope',
  '## 10. Developer decisions applied',
]

const FEATURE_PLAN_SECTIONS = [
  '## 1. Technical approach',
  '## 2. File layout',
  '## 3. Sequencing (TDD)',
  '## 5. Risks and mitigations',
]

// Features 001–005 predate the canonical plan/tasks shapes. Their specs already
// use the canonical ten-section shape, so only plan/tasks are grandfathered.
const LEGACY_PLAN_TASKS_FEATURES = new Set(['001', '002', '003', '004', '005'])

const REFERENCES_PREFIXES = [
  'specs/',
  'src/',
  'scripts/',
  'docs/',
  'public/',
  '.sources/data/',
  '.agents/',
  './',
  '../',
]

const errors = []
const fail = (file, message) => errors.push(`${file}: ${message}`)

function rel(path) {
  return relative(ROOT, path).split(sep).join('/')
}

function readCampaignFolders() {
  return readdirSync(CAMPAIGNS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^[0-9]{3}-/.test(entry.name))
    .map((entry) => entry.name)
    .sort()
}

function checkManifest(manifest) {
  for (const error of validateManifest(manifest)) {
    errors.push(`specs/campaigns/campaign-index.json: ${error}`)
  }

  const byFolder = new Map(manifest.campaigns.map((entry) => [entry.specFolder, entry]))
  for (const folder of readCampaignFolders()) {
    if (!byFolder.has(folder)) {
      fail(`specs/campaigns/${folder}`, 'campaign folder is not declared in campaign-index.json')
    }
  }

  const decisionIds = collectDecisionIds()
  for (const entry of manifest.campaigns) {
    for (const id of entry.decisions) {
      if (!decisionIds.has(id)) {
        fail(
          'specs/campaigns/campaign-index.json',
          `campaign ${entry.campaignId} references unregistered decision ${id}`,
        )
      }
    }
  }
}

function collectDecisionIds() {
  const ids = new Set()
  for (const file of readdirSync(SPECS_DIR)) {
    if (!/^decisions-.*\.md$/.test(file)) continue
    const text = readFileSync(join(SPECS_DIR, file), 'utf8')
    for (const match of text.matchAll(/^\|\s*(D-[0-9]{2,3})\s*\|/gm)) {
      ids.add(match[1])
    }
  }
  return ids
}

function parseSpecMeta(file, text) {
  const match = text.match(/<!--\s*spec-meta\s*\n([\s\S]*?)\n-->/)
  if (!match) {
    fail(rel(file), 'missing <!-- spec-meta {...} --> block')
    return null
  }
  let meta
  try {
    meta = JSON.parse(match[1])
  } catch (error) {
    fail(rel(file), `spec-meta is not valid JSON: ${error.message}`)
    return null
  }
  const allowed = new Set(['campaignId', 'document'])
  for (const key of Object.keys(meta)) {
    if (!allowed.has(key)) {
      fail(rel(file), `spec-meta has unknown key "${key}"`)
    }
  }
  if (!/^[0-9]{3}$/.test(meta.campaignId ?? '')) {
    fail(rel(file), 'spec-meta.campaignId must be a three-digit string')
  }
  if (!CAMPAIGN_DOCS.includes(meta.document)) {
    fail(rel(file), `spec-meta.document must be one of ${CAMPAIGN_DOCS.join(', ')}`)
  }
  return meta
}

function checkSections(file, kind, text) {
  for (const heading of REQUIRED_SECTIONS[kind]) {
    if (!text.includes(`\n${heading}`) && !text.startsWith(`${heading}\n`)) {
      fail(rel(file), `missing required section "${heading}"`)
    }
  }
}

function stripAnchor(token) {
  return token.split('#')[0]
}

function checkReferences(file, text) {
  for (const match of text.matchAll(/`([^`]+)`/g)) {
    const token = match[1].trim()
    if (token.includes('*') || token.includes('{') || token.includes('<')) continue
    if (!REFERENCES_PREFIXES.some((prefix) => token.startsWith(prefix))) continue
    if (token.startsWith('.sources/campaigns/')) continue
    const target = stripAnchor(token)
    if (!target) continue
    const relativeToFile = target.startsWith('./') || target.startsWith('../')
    const resolved = relativeToFile
      ? normalize(join(dirname(file), target))
      : join(ROOT, target)
    if (!existsSync(resolved)) {
      fail(rel(file), `referenced path does not exist: ${target}`)
    }
  }
}

function checkLineCitations(file, text) {
  for (const match of text.matchAll(/\b[A-Za-z0-9_./-]+\.(?:md|ts|tsx|css|json):\d+/g)) {
    fail(rel(file), `line-number citation is not allowed in normative docs: ${match[0]}`)
  }
}

function checkNeedsClarification(file, text, allowed) {
  if (!allowed && text.includes('[NEEDS CLARIFICATION]')) {
    fail(rel(file), '[NEEDS CLARIFICATION] is only allowed in out-of-scope or blocked scopes')
  }
}

function checkCampaignDocs(manifest) {
  for (const entry of manifest.campaigns) {
    const allowedClarification = entry.status !== 'active'
    for (const kind of CAMPAIGN_DOCS) {
      const file = join(CAMPAIGNS_DIR, entry.specFolder, `${kind}.md`)
      if (!existsSync(file)) {
        fail(rel(file), 'missing campaign document')
        continue
      }
      const text = readFileSync(file, 'utf8')
      const meta = parseSpecMeta(file, text)
      if (meta) {
        if (meta.campaignId !== entry.campaignId) {
          fail(
            rel(file),
            `spec-meta.campaignId ${meta.campaignId} does not match manifest ${entry.campaignId}`,
          )
        }
        if (meta.document !== kind) {
          fail(rel(file), `spec-meta.document must be "${kind}"`)
        }
      }
      checkSections(file, kind, text)
      checkReferences(file, text)
      checkLineCitations(file, text)
      checkNeedsClarification(file, text, allowedClarification)
    }

    const specFile = join(CAMPAIGNS_DIR, entry.specFolder, 'spec.md')
    if (existsSync(specFile)) {
      const spec = readFileSync(specFile, 'utf8')
      if (!spec.includes('## Implementation status')) {
        fail(rel(specFile), 'missing "## Implementation status" section')
      }
      if (!spec.includes('<!-- BEGIN GENERATED: implementation-status -->')) {
        fail(rel(specFile), 'missing generated implementation-status markers')
      }
    }
  }
}

function checkFeatureSpecs() {
  for (const folder of readdirSync(SPECS_DIR, { withFileTypes: true })) {
    if (!folder.isDirectory() || !/^[0-9]{3}-/.test(folder.name)) continue
    const featureDir = join(SPECS_DIR, folder.name)
    const featureNumber = folder.name.slice(0, 3)
    const specFile = join(featureDir, 'spec.md')
    if (!existsSync(specFile)) continue
    const text = readFileSync(specFile, 'utf8')
    checkReferences(specFile, text)
    checkLineCitations(specFile, text)
    if (text.includes('[NEEDS CLARIFICATION]')) {
      fail(rel(specFile), '[NEEDS CLARIFICATION] is not allowed in a feature spec')
    }
    checkCanonicalSections(specFile, text, FEATURE_SPEC_SECTIONS, 'spec-template')

    if (LEGACY_PLAN_TASKS_FEATURES.has(featureNumber)) continue

    const planFile = join(featureDir, 'plan.md')
    if (existsSync(planFile)) {
      const plan = readFileSync(planFile, 'utf8')
      checkCanonicalSections(planFile, plan, FEATURE_PLAN_SECTIONS, 'plan-template')
      if (!plan.includes('## 4. Decisions applied') && !plan.includes('## 4. Key decisions')) {
        fail(
          rel(planFile),
          'missing canonical section "## 4. Decisions applied" (or the legacy "## 4. Key decisions")',
        )
      }
    }

    const tasksFile = join(featureDir, 'tasks.md')
    if (existsSync(tasksFile)) {
      const tasks = readFileSync(tasksFile, 'utf8')
      if (!/^## Block \d+ /m.test(tasks)) {
        fail(
          rel(tasksFile),
          'missing canonical "## Block N — <theme>" section (see .specify/templates/overrides/tasks-template.md)',
        )
      }
    }
  }
}

function checkCanonicalSections(file, text, headings, templateName) {
  for (const heading of headings) {
    if (!text.includes(heading)) {
      fail(
        rel(file),
        `missing canonical section "${heading}" (see .specify/templates/overrides/${templateName}.md)`,
      )
    }
  }
}

function main() {
  const manifest = loadManifest()
  checkManifest(manifest)
  checkCampaignDocs(manifest)
  checkFeatureSpecs()

  if (errors.length > 0) {
    console.error(`lint:specs — ${errors.length} issue(s) found:\n`)
    for (const error of errors) console.error(`  - ${error}`)
    process.exit(1)
  }

  console.log(
    `lint:specs — ${manifest.campaigns.length} campaign(s) and the feature tree are consistent.`,
  )
}

main()
