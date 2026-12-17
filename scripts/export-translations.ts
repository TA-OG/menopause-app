/**
 * Export every translated string, with its English source, for the language
 * reviewer. Prints JSON to stdout: { locale: Row[] }.
 *
 * Each row has a stable `ref` that says exactly where the text lives, so a
 * reviewer's corrections can be written back to the right file:
 *   msg:<dotted.key>                          messages/<locale>.json
 *   plan:<recommendation_id>.<field>          content/wellness/i18n/<locale>/frameworks/*.yaml
 *   cultural:<file>#items.<id>.<field>        content/wellness/i18n/<locale>/cultural/<file>
 *   cultural:<file>#byTitle.<English title>.<field>
 *   legal:<doc>#<paragraph index>             src/content/legal/<locale>.ts
 *
 * Usage: npx tsx scripts/export-translations.ts > translations.json
 */
import * as fs from 'fs'
import * as path from 'path'
import * as yaml from 'js-yaml'
import type { WellnessFramework, WellnessRecommendation } from '../src/types/database'
import { dosesOf } from '../src/lib/plan-content-i18n'
import { LEGAL, LEGAL_DOCS } from '../src/content/legal'

const LOCALES = ['fr', 'es', 'de', 'pt'] as const
type Locale = (typeof LOCALES)[number]

export interface Row {
  priority: 1 | 2 | 3 | 4
  area: string
  english: string
  current: string
  ref: string
}

const ROOT = process.cwd()
const SAFETY_KEY = /disclaimer|safety|caution|emergency|severity|maxDaily|warning|gp|doctor/i
const SAFETY_TEXT = /DISCLAIMER:|\b999\b|\b111\b|emergency|A&E/i

function priorityFor(english: string, base: 2 | 3 | 4, ref: string): Row['priority'] {
  if (dosesOf(english).length > 0 || SAFETY_TEXT.test(english) || SAFETY_KEY.test(ref)) return 1
  return base
}

// ─── App interface (messages/*.json) ─────────────────────────────────────────

function flatten(obj: unknown, prefix = '', out = new Map<string, string>()): Map<string, string> {
  if (typeof obj === 'string') out.set(prefix, obj)
  else if (obj && typeof obj === 'object')
    for (const [k, v] of Object.entries(obj)) flatten(v, prefix ? `${prefix}.${k}` : k, out)
  return out
}

function messageRows(locale: Locale): Row[] {
  const en = flatten(JSON.parse(fs.readFileSync(path.join(ROOT, 'messages/en.json'), 'utf8')))
  const tr = flatten(JSON.parse(fs.readFileSync(path.join(ROOT, `messages/${locale}.json`), 'utf8')))
  return Array.from(en, ([key, english]) => {
    const ref = `msg:${key}`
    return { priority: priorityFor(english, 3, ref), area: `App: ${key.split('.')[0]}`, english, current: tr.get(key) ?? '', ref }
  })
}

// ─── Plan cards (framework overlays) ─────────────────────────────────────────

function planRows(locale: Locale): Row[] {
  const dir = path.join(ROOT, 'content/wellness/frameworks')
  const overlay: Record<string, Record<string, string>> = {}
  const trDir = path.join(ROOT, 'content/wellness/i18n', locale, 'frameworks')
  for (const f of fs.readdirSync(trDir).filter((f) => f.endsWith('.yaml')))
    Object.assign(overlay, yaml.load(fs.readFileSync(path.join(trDir, f), 'utf8')))
  const rows: Row[] = []
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.yaml') && f !== 'template.yaml')) {
    const fw = yaml.load(fs.readFileSync(path.join(dir, f), 'utf8')) as WellnessFramework
    const recs: WellnessRecommendation[] = [
      ...(fw.diet_adjustments ?? []),
      ...(fw.lifestyle_adjustments ?? []),
      ...(fw.mindset_recommendations ?? []),
      ...(fw.supplement_suggestions ?? []),
    ]
    for (const rec of recs)
      for (const field of ['title', 'body', 'disclaimer'] as const) {
        const english = rec[field]
        if (!english) continue
        const ref = `plan:${rec.id}.${field}`
        rows.push({
          priority: field === 'disclaimer' ? 1 : priorityFor(english, 2, ref),
          area: `Plan: ${fw.name ?? fw.id}`,
          english: english.trim(),
          current: (overlay[rec.id]?.[field] ?? '').trim(),
          ref,
        })
      }
  }
  return rows
}

// ─── Cultural content ────────────────────────────────────────────────────────

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.yaml') ? [path.join(dir, e.name)] : []
  )
}

/** Mirrors loadCulturalSource(): the block shapes the overlays key on. */
function culturalBlocks(file: string): { key: string; title?: string; body: string }[] {
  const doc = yaml.load(fs.readFileSync(file, 'utf8')) as Record<string, unknown>
  const out: { key: string; title?: string; body: string }[] = []
  const items = (list: unknown) => {
    for (const it of (list as { id: string; title?: string; body: string }[] | undefined) ?? [])
      out.push({ key: `items.${it.id}`, title: it.title, body: it.body })
  }
  items((doc.diet_context as { items?: unknown } | undefined)?.items)
  items(doc.lifestyle_context)
  items(doc.mindset_context)
  items(doc.supplement_context)
  for (const k of ['awareness', 'vitamin_d', 'nhs_navigation', 'food_access', 'mental_health_uk']) {
    const b = doc[k] as { title: string; body: string } | undefined
    if (b?.title) out.push({ key: `byTitle.${b.title}`, title: b.title, body: b.body })
  }
  return out
}

function culturalRows(locale: Locale): Row[] {
  const srcDir = path.join(ROOT, 'content/wellness/cultural')
  const rows: Row[] = []
  for (const file of walk(srcDir)) {
    const rel = path.relative(srcDir, file).split(path.sep).join('/')
    const trFile = path.join(ROOT, 'content/wellness/i18n', locale, 'cultural', rel)
    const tr = fs.existsSync(trFile)
      ? (yaml.load(fs.readFileSync(trFile, 'utf8')) as { items?: Record<string, { title?: string; body?: string }>; byTitle?: Record<string, { title?: string; body?: string }> })
      : {}
    for (const b of culturalBlocks(file)) {
      const t = b.key.startsWith('items.') ? tr.items?.[b.key.slice(6)] : tr.byTitle?.[b.key.slice(8)]
      for (const field of ['title', 'body'] as const) {
        const english = field === 'title' ? b.title : b.body
        if (!english) continue
        const ref = `cultural:${rel}#${b.key}.${field}`
        rows.push({
          priority: priorityFor(english, 2, ref),
          area: `Cultural: ${rel.replace(/\.yaml$/, '')}`,
          english: english.trim(),
          current: (t?.[field] ?? '').trim(),
          ref,
        })
      }
    }
  }
  return rows
}

// ─── Legal pages ─────────────────────────────────────────────────────────────

const paragraphs = (md: string) => md.trim().split(/\n\s*\n/).map((p) => p.trim())

function legalRows(locale: Locale): Row[] {
  const rows: Row[] = []
  for (const doc of LEGAL_DOCS) {
    const en = paragraphs(LEGAL.en[doc])
    const tr = paragraphs(LEGAL[locale][doc])
    if (en.length !== tr.length)
      throw new Error(`legal ${doc} (${locale}) has ${tr.length} paragraphs, English has ${en.length}; cannot pair them`)
    en.forEach((english, i) => {
      const ref = `legal:${doc}#${i}`
      rows.push({ priority: priorityFor(english, 4, ref) === 1 ? 1 : 4, area: `Legal: ${doc}`, english, current: tr[i], ref })
    })
  }
  return rows
}

const out: Record<string, Row[]> = {}
for (const locale of LOCALES) {
  out[locale] = [...planRows(locale), ...culturalRows(locale), ...messageRows(locale), ...legalRows(locale)]
    .filter((r) => r.english.trim() !== '')
    .sort((a, b) => a.priority - b.priority)
}
process.stdout.write(JSON.stringify(out))
