#!/usr/bin/env node
/**
 * lint:data — validates the campaign and player source transcriptions.
 *
 * `.sources/data/campaigns/{NNN}-{name}/campaignData.json` is a static input, so a
 * silent shape change would corrupt names, ordering or side composition for every
 * consumer. This script checks:
 *
 *   - every folder has a `campaignData.json`;
 *   - the campaign metadata matches the folder and the campaign manifest;
 *   - the file matches exactly one documented shape
 *     (`scenarioList`, `twoSided` or `nonLinear`, see
 *     `specs/campaigns/source-data.md`);
 *   - the shape's required fields have the expected types;
 *   - `.sources/data/player/aspects.json` is a non-empty array whose entries have
 *     non-empty `aspectId`, `aspectEnglishName` and `aspectSpanishName` strings,
 *     with unique identifiers covering the expected aspect id set. Order and
 *     label text are owned by the source file and are not checked here.
 *
 * Usage:
 *   node scripts/check-source-data.mjs
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DATA_DIR = join(ROOT, '.sources', 'data', 'campaigns')
const ASPECTS_FILE = join(ROOT, '.sources', 'data', 'player', 'aspects.json')
const MANIFEST = join(ROOT, 'specs', 'campaigns', 'campaign-index.json')
const EXPECTED_ASPECT_IDS = ['LEADERSHIP', 'JUSTICE', 'PROTECTION', 'AGGRESSION', 'POOL']

const SHAPES = {
  scenarioList: ['scenarioData'],
  twoSided: ['registration', 'resistance'],
  nonLinear: ['mainSchemes', 'villains', 'kingpin'],
}

// Campaigns without `scenarioData` have no scenarioNumber in campaignData.json.
// Campaign 010's mapping was confirmed with the developer: the five scenarios use
// their main scheme numbers (205-209) and the Kingpin finale uses 210.
// Campaigns 009 and 102 have no campaign instructions and keep `scenarios` empty.
const CONFIRMED_SCENARIO_NUMBERS = new Map([['010', new Set([205, 206, 207, 208, 209, 210])]])

const errors = []
const fail = (file, message) => errors.push(`${file}: ${message}`)

function rel(path) {
  return relative(ROOT, path).split(sep).join('/')
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function checkNamePair(file, value, keys) {
  if (!isRecord(value)) {
    fail(file, `expected an object with ${keys.join(' and ')}`)
    return false
  }
  let ok = true
  for (const key of keys) {
    if (!isNonEmptyString(value[key])) {
      fail(file, `${key} must be a non-empty string`)
      ok = false
    }
  }
  return ok
}

function checkScenarioList(file, data) {
  if (!Array.isArray(data.scenarioData) || data.scenarioData.length === 0) {
    fail(file, 'scenarioData must be a non-empty array')
    return
  }
  const numbers = new Set()
  for (const [index, scenario] of data.scenarioData.entries()) {
    const label = `scenarioData[${index}]`
    if (!isRecord(scenario)) {
      fail(file, `${label} must be an object`)
      continue
    }
    if (!Number.isInteger(scenario.scenarioNumber) || scenario.scenarioNumber < 1) {
      fail(file, `${label}.scenarioNumber must be a positive integer`)
    } else if (numbers.has(scenario.scenarioNumber)) {
      fail(file, `${label}.scenarioNumber ${scenario.scenarioNumber} is duplicated`)
    } else {
      numbers.add(scenario.scenarioNumber)
    }
    checkNamePair(file, scenario, ['scenarioEnglishName', 'scenarioSpanishName'])
    if (!isStringArray(scenario.requiredModularSets)) {
      fail(file, `${label}.requiredModularSets must be an array of strings`)
    }
    if (!isStringArray(scenario.recommendedModularSets)) {
      fail(file, `${label}.recommendedModularSets must be an array of strings`)
    }
    for (const key of ['mainSchemeEnglishName', 'mainSchemeSpanishName', 'modularSetCount']) {
      if (scenario[key] !== undefined && !isNonEmptyString(scenario[key])) {
        fail(file, `${label}.${key} must be a non-empty string when present`)
      }
    }
  }
}

function checkSide(file, data, side) {
  const label = side
  if (!checkNamePair(file, data[side], ['sideEnglishName', 'sideSpanishName'])) return
  const value = data[side]
  if (!Array.isArray(value.scenarios) || value.scenarios.length === 0) {
    fail(file, `${label}.scenarios must be a non-empty array`)
  } else {
    value.scenarios.forEach((scenario, index) => {
      const scenarioLabel = `${label}.scenarios[${index}]`
      if (!isRecord(scenario)) {
        fail(file, `${scenarioLabel} must be an object`)
        return
      }
      checkNamePair(file, scenario, ['leaderEnglishName', 'leaderSpanishName'])
      if (!Array.isArray(scenario.mainSchemes) || scenario.mainSchemes.length === 0) {
        fail(file, `${scenarioLabel}.mainSchemes must be a non-empty array`)
      } else {
        scenario.mainSchemes.forEach((scheme, schemeIndex) => {
          if (!isRecord(scheme)) {
            fail(file, `${scenarioLabel}.mainSchemes[${schemeIndex}] must be an object`)
            return
          }
          checkNamePair(file, scheme, ['schemeEnglishName', 'schemeSpanishName'])
        })
      }
      if (!isStringArray(scenario.modularSets)) {
        fail(file, `${scenarioLabel}.modularSets must be an array of strings`)
      }
    })
  }
}

function checkTwoSided(file, data) {
  checkSide(file, data, 'registration')
  checkSide(file, data, 'resistance')
}

function checkNonLinear(file, data) {
  if (!Array.isArray(data.mainSchemes) || data.mainSchemes.length === 0) {
    fail(file, 'mainSchemes must be a non-empty array')
  } else {
    const numbers = new Set()
    data.mainSchemes.forEach((scheme, index) => {
      if (!isRecord(scheme)) {
        fail(file, `mainSchemes[${index}] must be an object`)
        return
      }
      if (!Number.isInteger(scheme.schemeNumber)) {
        fail(file, `mainSchemes[${index}].schemeNumber must be an integer`)
      } else if (numbers.has(scheme.schemeNumber)) {
        fail(file, `mainSchemes[${index}].schemeNumber ${scheme.schemeNumber} is duplicated`)
      } else {
        numbers.add(scheme.schemeNumber)
      }
      checkNamePair(file, scheme, ['schemeEnglishName', 'schemeSpanishName'])
    })
  }
  if (!Array.isArray(data.villains) || data.villains.length === 0) {
    fail(file, 'villains must be a non-empty array')
  } else {
    data.villains.forEach((villain, index) => {
      if (!isRecord(villain)) {
        fail(file, `villains[${index}] must be an object`)
        return
      }
      checkNamePair(file, villain, ['villainEnglishName', 'villainSpanishName'])
    })
  }
  checkNamePair(file, data.kingpin, ['scenarioEnglishName', 'scenarioSpanishName'])
}

const SHAPE_CHECKS = {
  scenarioList: checkScenarioList,
  twoSided: checkTwoSided,
  nonLinear: checkNonLinear,
}

function detectShape(data) {
  return Object.entries(SHAPES)
    .filter(([, keys]) => keys.every((key) => key in data))
    .map(([shape]) => shape)
}

function checkPlayerAspects() {
  const file = rel(ASPECTS_FILE)
  if (!existsSync(ASPECTS_FILE)) {
    fail(file, 'missing aspects.json')
    return
  }
  let data
  try {
    data = JSON.parse(readFileSync(ASPECTS_FILE, 'utf8'))
  } catch (error) {
    fail(file, `invalid JSON: ${error.message}`)
    return
  }
  if (!Array.isArray(data) || data.length === 0) {
    fail(file, 'top level must be a non-empty array')
    return
  }

  const seen = new Set()
  data.forEach((entry, index) => {
    const label = `aspects[${index}]`
    if (!isRecord(entry)) {
      fail(file, `${label} must be an object`)
      return
    }
    for (const key of ['aspectId', 'aspectEnglishName', 'aspectSpanishName']) {
      if (!isNonEmptyString(entry[key])) {
        fail(file, `${label}.${key} must be a non-empty string`)
      }
    }
    if (isNonEmptyString(entry.aspectId)) {
      if (seen.has(entry.aspectId)) {
        fail(file, `${label}.aspectId "${entry.aspectId}" is duplicated`)
      } else {
        seen.add(entry.aspectId)
      }
    }
  })

  for (const expectedId of EXPECTED_ASPECT_IDS) {
    if (!seen.has(expectedId)) {
      fail(file, `missing expected aspectId "${expectedId}"`)
    }
  }
  for (const id of seen) {
    if (!EXPECTED_ASPECT_IDS.includes(id)) {
      fail(file, `unexpected aspectId "${id}"`)
    }
  }
}

function loadManifest() {
  if (!existsSync(MANIFEST)) {
    fail(rel(MANIFEST), 'campaign manifest is missing')
    return new Map()
  }
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
  return new Map(manifest.campaigns.map((entry) => [entry.campaignId, entry]))
}

const RULEBOOK_INSTRUCTIONS_TOP_KEYS = ['campaignId', 'placeholder', 'campaignSetup', 'campaignVictory', 'scenarios']
const RULEBOOK_INSTRUCTION_KEYS = ['textEnglish', 'textSpanish', 'expertOnly']
const RULEBOOK_SCENARIO_KEYS = ['scenarioNumber', 'setup', 'victory']
const EXPERT_MARKER_PREFIXES = ['Expert Campaign Only:', 'Sólo en modo Experto:', 'Modo Experto:']
const NO_EN_CAMPAIGN_IDS = new Set(['001', '101', '102'])

function checkExactKeys(file, label, value, keys) {
  const actual = Object.keys(value)
  for (const key of keys) {
    if (!actual.includes(key)) {
      fail(file, `${label} is missing key "${key}"`)
    }
  }
  for (const key of actual) {
    if (!keys.includes(key)) {
      fail(file, `${label} has unexpected key "${key}"`)
    }
  }
}

function isExpertMarkerPrefix(text) {
  return EXPERT_MARKER_PREFIXES.some((prefix) => text.startsWith(prefix))
}

function checkInstructionObject(file, data, label, campaignId) {
  if (!isRecord(data)) {
    fail(file, `${label} must be an object`)
    return
  }
  checkExactKeys(file, label, data, RULEBOOK_INSTRUCTION_KEYS)
  for (const key of ['textEnglish', 'textSpanish']) {
    if (typeof data[key] !== 'string') {
      fail(file, `${label}.${key} must be a string`)
    }
  }
  if (typeof data.expertOnly !== 'boolean') {
    fail(file, `${label}.expertOnly must be a boolean`)
  }
  for (const key of ['textEnglish', 'textSpanish']) {
    if (typeof data[key] !== 'string') continue
    if (data[key] !== data[key].trim()) {
      fail(file, `${label}.${key} must be trimmed`)
    }
    if (/[\n\t]/.test(data[key])) {
      fail(file, `${label}.${key} must not contain line breaks or tabs`)
    }
    if (/\s{2,}/.test(data[key])) {
      fail(file, `${label}.${key} must not contain repeated whitespace`)
    }
    if (isExpertMarkerPrefix(data[key])) {
      fail(file, `${label}.${key} must not start with an expert marker`)
    }
  }
  if (typeof data.textEnglish === 'string' && typeof data.textSpanish === 'string') {
    if (data.textEnglish.trim() === '' && data.textSpanish.trim() === '') {
      fail(file, `${label} must have at least one non-whitespace text`)
    }
  }
  if (typeof data.textEnglish === 'string' && !NO_EN_CAMPAIGN_IDS.has(campaignId)) {
    if (data.textEnglish.trim() === '') {
      fail(file, `${label}.textEnglish must be a non-empty string for campaign ${campaignId}`)
    }
  }
  if (typeof data.textSpanish === 'string' && data.textSpanish.trim() === '') {
    fail(file, `${label}.textSpanish must be non-empty`)
  }
}

function checkScenarioEntry(file, data, label, campaignId) {
  if (!isRecord(data)) {
    fail(file, `${label} must be an object`)
    return
  }
  checkExactKeys(file, label, data, RULEBOOK_SCENARIO_KEYS)
  if (!Array.isArray(data.setup)) {
    fail(file, `${label}.setup must be an array`)
  } else {
    data.setup.forEach((item, index) => checkInstructionObject(file, item, `${label}.setup[${index}]`, campaignId))
  }
  if (!Array.isArray(data.victory)) {
    fail(file, `${label}.victory must be an array`)
  } else {
    data.victory.forEach((item, index) => checkInstructionObject(file, item, `${label}.victory[${index}]`, campaignId))
  }
}

function expectedScenarioNumbers(folder) {
  const confirmed = CONFIRMED_SCENARIO_NUMBERS.get(folder.slice(0, 3))
  if (confirmed) return confirmed
  const file = join(DATA_DIR, folder, 'campaignData.json')
  if (!existsSync(file)) return null
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'))
    if (Array.isArray(data.scenarioData)) {
      return new Set(data.scenarioData.map((scenario) => scenario.scenarioNumber))
    }
  } catch {
    // no expected set
  }
  return null
}

function checkRulebookInstructionsFile(file, folder) {
  const relFile = rel(file)
  if (!existsSync(file)) {
    fail(relFile, 'missing rulebookInstructionsData.json')
    return
  }
  let data
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    fail(relFile, `invalid JSON: ${error.message}`)
    return
  }
  if (!isRecord(data)) {
    fail(relFile, 'top level must be an object')
    return
  }
  checkExactKeys(relFile, 'top level', data, RULEBOOK_INSTRUCTIONS_TOP_KEYS)
  if (!isNonEmptyString(data.campaignId)) {
    fail(relFile, 'campaignId must be a non-empty string')
  } else if (data.campaignId !== folder.slice(0, 3)) {
    fail(relFile, `campaignId "${data.campaignId}" does not match folder prefix "${folder.slice(0, 3)}"`)
  }
  if (typeof data.placeholder !== 'boolean') {
    fail(relFile, 'placeholder must be a boolean')
  }
  for (const key of ['campaignSetup', 'campaignVictory']) {
    if (!Array.isArray(data[key])) {
      fail(relFile, `${key} must be an array`)
      continue
    }
    data[key].forEach((item, index) => checkInstructionObject(relFile, item, `${key}[${index}]`, data.campaignId))
  }
  if (!Array.isArray(data.scenarios)) {
    fail(relFile, 'scenarios must be an array')
    return
  }
  const numbers = new Set()
  let lastNumber = 0
  let instructionCount = 0
  for (const key of ['campaignSetup', 'campaignVictory']) {
    if (Array.isArray(data[key])) instructionCount += data[key].length
  }
  data.scenarios.forEach((scenario, index) => {
    const label = `scenarios[${index}]`
    if (!isRecord(scenario)) {
      fail(relFile, `${label} must be an object`)
      return
    }
    checkExactKeys(relFile, label, scenario, RULEBOOK_SCENARIO_KEYS)
    if (!Number.isInteger(scenario.scenarioNumber) || scenario.scenarioNumber < 1) {
      fail(relFile, `${label}.scenarioNumber must be a positive integer`)
    } else if (numbers.has(scenario.scenarioNumber)) {
      fail(relFile, `${label}.scenarioNumber ${scenario.scenarioNumber} is duplicated`)
    } else {
      numbers.add(scenario.scenarioNumber)
    }
    if (Number.isInteger(scenario.scenarioNumber)) {
      if (scenario.scenarioNumber <= lastNumber) {
        fail(relFile, `${label}.scenarioNumber must be greater than the previous scenarioNumber`)
      }
      lastNumber = scenario.scenarioNumber
    }
    checkScenarioEntry(relFile, scenario, label, data.campaignId)
    if (Array.isArray(scenario.setup)) instructionCount += scenario.setup.length
    if (Array.isArray(scenario.victory)) instructionCount += scenario.victory.length
  })
  if (data.placeholder === true) {
    if (instructionCount > 0) {
      fail(relFile, 'placeholder files must not contain instruction objects')
    }
  } else if (instructionCount === 0) {
    fail(relFile, 'non-placeholder files must contain at least one instruction object')
  }
  const expected = expectedScenarioNumbers(folder)
  if (expected) {
    for (const number of numbers) {
      if (!expected.has(number)) {
        fail(relFile, `scenarios scenarioNumber ${number} is not present in campaignData.json`)
      }
    }
    for (const number of expected) {
      if (!numbers.has(number)) {
        fail(relFile, `scenarios is missing scenarioNumber ${number}`)
      }
    }
  } else if (numbers.size > 0) {
    fail(relFile, 'scenarios must be empty for campaigns without scenarioNumber in campaignData.json')
  }
}

function main() {
  checkPlayerAspects()
  const manifest = loadManifest()
  const folders = readdirSync(DATA_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^[0-9]{3}-/.test(entry.name))
    .map((entry) => entry.name)
    .sort()

  for (const folder of folders) {
    const campaignId = folder.slice(0, 3)
    const file = join(DATA_DIR, folder, 'campaignData.json')
    if (!existsSync(file)) {
      fail(rel(file), 'missing campaignData.json')
      continue
    }
    let data
    try {
      data = JSON.parse(readFileSync(file, 'utf8'))
    } catch (error) {
      fail(rel(file), `invalid JSON: ${error.message}`)
      continue
    }
    if (!isRecord(data)) {
      fail(rel(file), 'top level must be an object')
      continue
    }
    if (!isNonEmptyString(data.campaignEnglishName) || !isNonEmptyString(data.campaignSpanishName)) {
      fail(rel(file), 'campaignEnglishName and campaignSpanishName must be non-empty strings')
    }
    if (data.campaignId !== campaignId) {
      fail(rel(file), `campaignId "${data.campaignId}" does not match folder prefix "${campaignId}"`)
    }
    const manifestEntry = manifest.get(campaignId)
    if (!manifestEntry) {
      fail(rel(file), `campaign ${campaignId} is missing from campaign-index.json`)
    } else if (manifestEntry.sourceDataFolder !== folder) {
      fail(
        rel(file),
        `sourceDataFolder "${manifestEntry.sourceDataFolder}" does not match folder "${folder}"`,
      )
    }

    const shapes = detectShape(data)
    if (shapes.length !== 1) {
      fail(
        rel(file),
        `expected exactly one documented shape, found ${shapes.length === 0 ? 'none' : shapes.join(', ')}`,
      )
      continue
    }
    SHAPE_CHECKS[shapes[0]](rel(file), data)
  }

  for (const folder of folders) {
    checkRulebookInstructionsFile(join(DATA_DIR, folder, "rulebookInstructionsData.json"), folder)
  }

  for (const campaignId of manifest.keys()) {
    if (!folders.some((folder) => folder.startsWith(`${campaignId}-`))) {
      fail(rel(MANIFEST), `campaign ${campaignId} has no source data folder`)
    }
  }

  if (errors.length > 0) {
    console.error(`lint:data — ${errors.length} issue(s) found:\n`)
    for (const error of errors) console.error(`  - ${error}`)
    process.exit(1)
  }

  console.log(
    `lint:data — ${folders.length} campaign source folder(s) match a documented shape; player aspect catalog is valid.`,
  )
}

main()
