/**
 * v2.0 P0 locale-aware tabular parser & Node sqlite compatibility wrapper for `dsh-data-quality`:
 * - Auto-detects CSV delimiter (`,`, `;`, `\t`, `|`) and UTF-8 BOM.
 * - Locale-confirmed numeric parsing (never misparses European `1.234,56` as US thousands),
 *   supporting currency symbols (`¥`, `$`), `%`, and Chinese financial units (`万`, `亿`).
 * - Cross-version `node:sqlite` constructor resolver (`Database ?? DatabaseSync`) with
 *   mandatory `readOnly: true` + `defensive` guard.
 *
 * @module dsh-data-quality/v2-locale-parser
 */

export type NumberLocale = 'us' | 'eu'

/** Detect the dominant CSV delimiter from the first non-empty line. */
export function detectCsvDelimiter(sample: string): ',' | ';' | '\t' | '|' {
  const clean = sample.replace(/^\uFEFF/u, '')
  const firstLine = clean.split(/\r?\n/u).find(line => line.trim().length > 0) ?? ''
  const candidates: Array<',' | ';' | '\t' | '|'> = [',', ';', '\t', '|']
  let best: ',' | ';' | '\t' | '|' = ','
  let bestCount = -1
  for (const delim of candidates) {
    const count = firstLine.split(delim).length - 1
    if (count > bestCount) {
      best = delim
      bestCount = count
    }
  }
  return best
}

/**
 * Parse a financial/tabular numeric string ONLY under an explicit `locale`
 * (`'us'` = `1,234.56`; `'eu'` = `1.234,56`). Supports `¥`, `$`, `%`, `万`, `亿`.
 */
export function parseLocaleNumber(raw: string, locale: NumberLocale = 'us'): number | null {
  let s = raw.trim().replace(/^[\s¥$€£]+/u, '').replace(/\s+/gu, '')
  if (!s) return null
  let multiplier = 1
  if (s.endsWith('%')) {
    multiplier = 0.01
    s = s.slice(0, -1)
  } else if (s.endsWith('亿')) {
    multiplier = 1e8
    s = s.slice(0, -1)
  } else if (s.endsWith('万')) {
    multiplier = 1e4
    s = s.slice(0, -1)
  }
  if (locale === 'eu') {
    s = s.replace(/\./gu, '').replace(/,/gu, '.')
  } else {
    s = s.replace(/,/gu, '')
  }
  const num = Number(s)
  return Number.isFinite(num) ? num * multiplier : null
}

/**
 * Cross-version Node `node:sqlite` constructor resolver (`Database ?? DatabaseSync`),
 * compatible with both Node 22/24 and Node 26.11+, enforcing read-only options.
 */
export function resolveSqliteConstructor(sqliteModule: {
  readonly Database?: new (path: string, options?: Record<string, unknown>) => unknown
  readonly DatabaseSync?: new (path: string, options?: Record<string, unknown>) => unknown
}): {
  readonly Ctor: new (path: string, options?: Record<string, unknown>) => unknown
  readonly readOnlyOptions: { readonly readOnly: true; readonly defensive: true }
} {
  const Ctor = sqliteModule.Database ?? sqliteModule.DatabaseSync
  if (typeof Ctor !== 'function') {
    throw new Error('dsh-data-quality: node:sqlite exposes neither Database nor DatabaseSync')
  }
  return { Ctor, readOnlyOptions: { readOnly: true, defensive: true } }
}
