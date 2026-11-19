#!/usr/bin/env node
/**
 * lint:lang — enforces `AGENTS.md` → `## Language`: technical development
 * documents are written in English.
 *
 * The check is deliberately conservative. A line is only reported when, after
 * removing everything that cannot be untranslated prose, it still carries
 * Spanish function words. That protects the two things we deliberately keep in
 * Spanish:
 *
 *   - user-facing data values (UI labels, card names, status labels, campaign
 *     and scenario titles), which the constitution mandates be in European
 *     Spanish;
 *   - the transcribed source data under `.sources/data/`, which is never
 *     translated at all.
 *
 * Usage:
 *   node scripts/check-doc-lang.js           # fail on findings
 *   node scripts/check-doc-lang.js --report  # always exit 0, just print
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** Vendored third-party skills: upstream language, never translated. */
const VENDORED = [
  '.agents/skills/vercel-react-best-practices',
  '.agents/skills/frontend-design',
  '.agents/skills/typescript-advanced-types',
]

/** Source data transcribed from the physical sheets: data, never prose. */
const DATA_PREFIXES = ['.sources/data/']

/** Docs that legitimately contain Spanish quotes of user-facing values. */
const DOC_ROOTS = ['specs/', 'docs/', '.agents/skills/']

/**
 * Preserved Spanish values. Matched as substrings against the raw line, so a
 * finding survives edits elsewhere in the file. Every entry is a value the
 * player sees in the app, or a source datum.
 */
const ALLOWED = [
  // Campaign / scenario titles as printed on the Spanish sheets.
  'La Tiranía de Cráneo Rojo', 'No Temeré Ningún Mal', 'La Tiranía de Groot',
  // Status labels (canonical European Spanish).
  'En curso', 'Completada', 'Abandonada', 'Derrotada', 'En Progreso',
  'Completado', 'Abandonado',
  // Common UI labels and message fragments quoted in specs.
  'No seleccionar', 'No disponible', 'Notas de campaña', 'Aleatorio',
  'Omitir', 'Cancelar', 'Atrás', 'Siguiente', 'Guardar', 'Borrar',
  // Long-form Spanish UI strings quoted in data specs and visual specs.
  'Todas las obligaciones han sido añadidas al mazo del jugador',
  'ya no puede modificar su elección', 'Progreso de',
  // Sheet-derived nouns used inside otherwise English sentences.
  'mejora', 'escenario', 'jugador',
]

/**
 * High-signal Spanish tokens. Chosen to be words that do not appear in
 * English technical writing, so false positives stay near zero.
 */
const MARKERS = new Set(
  (
    'de la el los las un una unas unos del al se en por para con sin sobre como más pero ' +
    'resuelto resuelta pendientes aplica aplicada aplica session sesión sesion sesiones ' +
    'hallazgo hallazgos verificar verificado bloqueado bloqueada escenario escenarios ' +
    'campaña campañas campanas jugador jugadores jugadora mazo mazos nombre nombres ' +
    'dato datos campo campos regla reglas está están esta este esto son ser ' +
    'debe deben hacen hacer usa usar usando cuando crea crear redactar redacta ' +
    'revisar revisa guía ficha fichas carta cartas ejemplo ejemplos siguiente ' +
    'anterior actual todas todo todos nada vacío vacia única unico mismo ' +
    'también solo ya entre hasta desde donde porque pero tiene tienen ' +
    'puede pueden debe deben mismo misma rápido rápida ' +
    'necesita necesitan queda quedan mayor menor primero segundo último ' +
    'así aquí allí entonces cuando entonces'
  ).split(/\s+/),
)

/** Strip fenced code blocks. */
function stripFences(lines) {
  const out = []
  let fence = null
  for (const line of lines) {
    const m = line.match(/^\s*(`{3,}|~{3,})/)
    if (m) {
      if (fence === null) fence = m[1][0]
      else if (fence === m[1][0]) fence = null
      out.push('')
      continue
    }
    out.push(fence === null ? line : '')
  }
  return out
}

/** Remove inline code, quoted strings, URLs and link targets. */
function stripInline(line) {
  return line
    .replace(/`[^`]*`/g, ' ')
    .replace(/"[^"]*"/g, ' ')
    .replace(/“[^”]*”/g, ' ')
    .replace(/'[^']*'/g, ' ')
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/, '')
    .replace(/^\s*[-*+]\s+/, '')
    .replace(/^\s*>\s?/, '')
    .replace(/^\s*\|/, '')
    .replace(/\|/g, ' ')
    .replace(/^\s*\d+[.)]\s+/, '')
}

function markerCount(text) {
  const words = text.toLowerCase().match(/[a-záéíóúüñ]+/g) ?? []
  return words.filter((w) => MARKERS.has(w)).length
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const abs = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(abs)
    else if (entry.name.endsWith('.md')) yield abs
  }
}

function isExcluded(rel) {
  const p = rel.split(sep).join('/')
  return (
    VENDORED.some((v) => p.startsWith(v)) ||
    DATA_PREFIXES.some((d) => p.startsWith(d)) ||
    !DOC_ROOTS.some((d) => p.startsWith(d))
  )
}

const files = []
for (const abs of walk(ROOT)) {
  const rel = relative(ROOT, abs)
  if (!isExcluded(rel)) continue
  files.push(rel)
}
files.sort()

const findings = []
for (const rel of files) {
  const raw = readFileSync(join(ROOT, rel), 'utf8').split('\n')
  const lines = stripFences(raw)
  lines.forEach((line, i) => {
    if (!line.trim()) return
    if (ALLOWED.some((a) => line.includes(a))) return
    if (markerCount(stripInline(line)) < 2) return
    findings.push({ file: rel, line: i + 1, text: line.trim() })
  })
}

const reportOnly = process.argv.includes('--report')
if (findings.length === 0) {
  console.log(`lint:lang — ${files.length} document(s) checked, no untranslated Spanish prose found.`)
  process.exit(0)
}

console.log(`lint:lang — ${findings.length} line(s) with untranslated Spanish prose in ${new Set(findings.map((f) => f.file)).size} file(s):\n`)
let current = null
for (const f of findings) {
  if (f.file !== current) {
    current = f.file
    console.log(`  ${current}`)
  }
  console.log(`    ${String(f.line).padStart(5)}: ${f.text.slice(0, 110)}`)
}
console.log(
  `\nTranslate the prose to English. If a Spanish value is user-facing data ` +
    `(UI label, card name, status label, campaign/scenario title) it must be ` +
    `wrapped in quotes or backticks so it is recognised as data, and added to ` +
    `ALLOWED in scripts/check-doc-lang.js if it trips the check.`,
)

if (reportOnly) process.exit(0)
process.exit(1)
