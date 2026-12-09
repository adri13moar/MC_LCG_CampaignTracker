#!/usr/bin/env node
/**
 * lint:tokens — keeps the runtime theme aligned with the shared visual contract.
 *
 * The canonical contract lives in `specs/campaigns/visual_spec.md`; the runtime
 * tokens live in `src/index.css`, `src/features/shared-theme/styles/tokens.css`
 * and the campaign theme files. This script checks the runtime side:
 *
 *   - every `var(--token)` used by a stylesheet is defined somewhere;
 *   - colors are declared as tokens, not hardcoded in component rules;
 *   - `--shadow-card` (retired in favour of `--shadow-md`) is not reintroduced.
 *
 * Hardcoded colors inside a custom-property declaration are allowed: that is
 * where tokens are defined. Everything else must go through `var(--token)`.
 *
 * Usage:
 *   node scripts/check-visual-tokens.mjs
 */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC_DIR = join(ROOT, 'src')
const STYLESHEET_EXTENSIONS = new Set(['.css'])
const RETIRED_TOKENS = new Set(['--shadow-card', '--shadow-card-hover'])

const errors = []
const fail = (file, message) => errors.push(`${file}: ${message}`)

function rel(path) {
  return relative(ROOT, path).split(sep).join('/')
}

function walk(directory) {
  const files = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...walk(full))
    } else if (STYLESHEET_EXTENSIONS.has(extname(entry.name))) {
      files.push(full)
    }
  }
  return files
}

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '')
}

function collectTokens(files) {
  const defined = new Map()
  for (const file of files) {
    const text = stripComments(readFileSync(file, 'utf8'))
    for (const match of text.matchAll(/(^|\n)\s*(--[a-z0-9-]+)\s*:/gi)) {
      const token = match[2]
      if (!defined.has(token)) defined.set(token, file)
    }
  }
  return defined
}

function checkUsage(file, text, defined) {
  for (const match of text.matchAll(/var\(\s*(--[a-z0-9-]+)\s*(,|\))/gi)) {
    const token = match[1]
    if (RETIRED_TOKENS.has(token)) {
      fail(rel(file), `retired token ${token} is still referenced; use --shadow-md/--shadow-lg`)
      continue
    }
    // A fallback (`var(--x, fallback)`) may reference a token that only exists at runtime,
    // but a bare reference must resolve to a declaration we can see.
    if (!defined.has(token) && match[2] === ')') {
      fail(rel(file), `undefined token ${token}`)
    }
  }
}

function checkHardcodedColors(file, text) {
  const lines = text.split('\n')
  let insideTokenDeclaration = false
  for (const [index, line] of lines.entries()) {
    if (/^\s*--[a-z0-9-]+\s*:/i.test(line)) {
      insideTokenDeclaration = true
      continue
    }
    if (line.includes(';')) insideTokenDeclaration = false
    if (insideTokenDeclaration) continue

    // `background: linear-gradient(...)` and `box-shadow` legitimately inline color stops
    // in campaign theme declarations; they are still reported unless they sit in a token.
    if (/(?:^|[^-])(?:color|background|border(?:-[a-z]+)?|fill|stroke|box-shadow|outline)\s*:\s*[^;]*#[0-9a-f]{3,8}\b/i.test(line)) {
      fail(rel(file), `hardcoded color on line ${index + 1}: ${line.trim()}`)
    }
    if (/(?:^|[^-])(?:color|background|border(?:-[a-z]+)?|fill|stroke)\s*:\s*[^;]*\b(?:rgba?|hsla?)\(/i.test(line)) {
      fail(rel(file), `hardcoded color function on line ${index + 1}: ${line.trim()}`)
    }
    if (/(?:^|[^-])(?:color|background)\s*:\s*(?:white|black)\b/i.test(line)) {
      fail(rel(file), `hardcoded color keyword on line ${index + 1}: ${line.trim()}`)
    }
  }
}

function main() {
  const files = walk(SRC_DIR)
  const defined = collectTokens(files)

  for (const file of files) {
    const text = stripComments(readFileSync(file, 'utf8'))
    checkUsage(file, text, defined)
    checkHardcodedColors(file, text)
  }

  if (errors.length > 0) {
    console.error(`lint:tokens — ${errors.length} issue(s) found:\n`)
    for (const error of errors) console.error(`  - ${error}`)
    process.exit(1)
  }

  console.log(`lint:tokens — ${files.length} stylesheet(s) use only declared tokens.`)
}

main()
