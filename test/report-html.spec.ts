/**
 * Self-contained HTML renderer tests: the profile/clean reports become a
 * single-file offline document with inlined CSS/JS, no external requests, the
 * DAMA six-dimension scorecard, the column-profile table, the cleaning
 * summary table, and a versioned report schema.
 * @module dsh-data-quality/test/report-html.spec
 */

import { describe, expect, it } from 'vitest'
import { parseDelimited } from '../src/dataset.ts'
import { profileTable, type ProfileReport } from '../src/profile.ts'
import { resolveConfig } from '../src/config.ts'
import { renderCleanHtml, renderCitationsHtml, renderProfileHtml, renderVerifyHtml } from '../src/report-html.ts'
import { REPORT_SCHEMA_VERSION } from '../src/version.ts'
import { DIRTY_CSV } from './harness.ts'
import type { VerifyReport } from '../src/verify.ts'
import type { CitationCheckPersisted } from '../src/service.ts'

const config = resolveConfig()
const GENERATED_AT = Date.UTC(2026, 7, 19, 8, 0, 0)

function profile(): ProfileReport {
  return profileTable(parseDelimited(DIRTY_CSV, ',', config), { dataset: 'dirty.csv', generatedAt: GENERATED_AT })
}

describe('renderProfileHtml', () => {
  it('produces a self-contained document: inlined style/script, no external requests', () => {
    const html = renderProfileHtml(profile())
    expect(html).toContain('<!doctype html>')
    expect(html).toContain('<style>')
    expect(html).toContain('</style>')
    expect(html).toContain('<script>')
    expect(html).toContain('</script>')
    expect(html).not.toContain('<link')
    expect(html).not.toContain('src="http')
    expect(html).not.toContain('https://')
  })

  it('carries the DAMA six dimensions and the profile summary table', () => {
    const html = renderProfileHtml(profile())
    expect(html).toContain('DAMA six-dimension quality scorecard')
    for (const dimension of ['completeness', 'uniqueness', 'validity', 'consistency', 'timeliness', 'accuracy']) {
      expect(html).toContain(dimension)
    }
    expect(html).toContain('Column profile')
    expect(html).toContain('Numeric distribution')
  })

  it('escapes dataset values so they cannot break out of the markup', () => {
    const table = parseDelimited('name,note\na<b&c,"x<y"\n', ',', config)
    const report = profileTable(table, { dataset: 'd<irty>.csv', generatedAt: GENERATED_AT })
    const html = renderProfileHtml(report)
    expect(html).toContain('a&lt;b&amp;c')
    expect(html).not.toContain('a<b&c')
  })

  it('records the versioned report schema', () => {
    const report = profile()
    expect(report.schemaVersion).toBe(REPORT_SCHEMA_VERSION)
    expect(renderProfileHtml(report)).toContain(`schema v${REPORT_SCHEMA_VERSION}`)
  })
})

describe('renderCleanHtml', () => {
  it('renders the per-rule cleaning summary table', () => {
    const html = renderCleanHtml(
      { inputRows: 10, outputRows: 8, logs: [{ rule: 'dedupe', affectedRows: 2, detail: 'removed 2 duplicate row(s)' }] },
      'dirty.csv',
    )
    expect(html).toContain('Cleaning summary')
    expect(html).toContain('dedupe')
    expect(html).toContain('removed 2 duplicate row(s)')
    expect(html).toContain('removed 2 rows')
    expect(html).not.toContain('<link')
    expect(html).not.toContain('https://')
  })
})

describe('renderVerifyHtml / renderCitationsHtml', () => {
  const source = { sha256: 'a'.repeat(64), bytes: 10, format: 'csv' as const, extension: '.csv', compressed: false }
  const verify: VerifyReport = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    dataset: 'dirty.csv',
    workspace: '/workspace',
    passed: false,
    rowCount: 2,
    generatedAt: GENERATED_AT,
    source,
    schemaSha256: 'b'.repeat(64),
    rules: [
      {
        ruleIndex: 0,
        rule: 'not-null',
        passed: false,
        failedCount: 1,
        checkedCount: 2,
        evidence: [{ rowIndex: 1, values: { a: null } }],
      },
    ],
    expectations: [
      { metric: 'rowCount', expected: 2, actual: 2, tolerance: 1e-9, comparator: '==', passed: true },
      { metric: 'missingRate', column: 'a', expected: 0.5, actual: 0.5, tolerance: 1e-9, comparator: '<=', passed: true },
    ],
    schema: {
      passed: false,
      score: 0.5,
      passedChecks: 1,
      totalChecks: 2,
      checks: [
        { check: 'type', column: 'a', passed: false, checkedCount: 2, failedCount: 1, score: 0.5, evidence: [{ rowIndex: 1, values: { a: 'x' } }] },
        { check: 'not-null', column: 'a', passed: true, checkedCount: 2, failedCount: 0, score: 1, evidence: [] },
      ],
    },
  }

  it('renders failed evidence, both comparator styles, and the schema table', () => {
    const html = renderVerifyHtml(verify)
    expect(html).toContain('Verification: dirty.csv — FAILED')
    expect(html).toContain('Rule results')
    expect(html).toContain('Metric expectations')
    expect(html).toContain('Schema conformance — FAIL')
    expect(html).toContain('row 1: a=null')
    expect(html).toContain('&lt;=')
    expect(html).toContain('dim-fail')
    expect(html).not.toContain('<link')
    expect(html).not.toContain('https://')
  })

  it('renders an empty-expectation verification without a metric section', () => {
    const { schema: _schema, ...withoutSchema } = verify
    void _schema
    const html = renderVerifyHtml({ ...withoutSchema, expectations: [] })
    expect(html).toContain('Verification: dirty.csv')
    expect(html).not.toContain('Metric expectations')
    expect(html).not.toContain('Schema conformance')
  })

  it('renders citation statuses and escapes report text', () => {
    const report: CitationCheckPersisted = {
      schemaVersion: REPORT_SCHEMA_VERSION,
      dataset: 'd<irty>.csv',
      checked: 2,
      verified: 1,
      mismatched: 1,
      notFound: 0,
      unverifiable: 0,
      results: [
        { id: 'c1', status: 'verified', actual: 1.2, note: 'equals' },
        { id: 'c2', status: 'mismatch', actual: 'x<y', note: 'bad <tag>' },
      ],
      source,
      generatedAt: GENERATED_AT,
    }
    const html = renderCitationsHtml(report)
    expect(html).toContain('Citation check: d&lt;irty&gt;.csv')
    expect(html).toContain('verified')
    expect(html).toContain('mismatch')
    expect(html).toContain('x&lt;y')
    expect(html).not.toContain('<link')
  })
})

describe('scorecard severity rendering', () => {
  it('renders a failing dimension class for a weak score', () => {
    const table = parseDelimited('a\n1\nx\n', ',', config)
    const report = profileTable(table, { dataset: 'mixed.csv', generatedAt: GENERATED_AT })
    expect(renderProfileHtml(report)).toContain('dim-fail')
  })
})
