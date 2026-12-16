/**
 * Web card rendering tests: durable metadata projections render without host
 * I/O, missing/legacy metadata falls back to the text blocks, and report
 * projections tolerate older or partial metadata shapes.
 * @module dsh-data-quality/test/client-card
 */

import { describe, expect, it } from 'vitest'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DataQualityCard } from '../src/client/index.js'

const t = (key: string): string => key
const disclosure = () => ({ expanded: true, toggle: () => {} })
const openFile = () => {}

function render(toolName: string, meta: Record<string, unknown> | undefined, text = 'legacy tool text'): string {
  return renderToStaticMarkup(React.createElement(DataQualityCard, {
    block: {
      content: [{ type: 'text', text }],
      ...(meta === undefined ? {} : { meta }),
    },
    phase: 'result',
    toolName,
    t,
    useDisclosure: disclosure,
    openFile,
  }))
}

describe('DataQualityCard', () => {
  it('renders a data-profile card from durable metadata', () => {
    const html = render('data_profile', {
      kind: 'data-profile',
      dataset: 'dirty.csv',
      rows: 10,
      columns: 6,
      duplicateRows: 1,
      overall: 0.932,
      weightedOverall: 0.932,
      dimensions: [{ name: 'validity', score: 0.914 }, { name: 'string', score: null }],
      sourceSha256: 'a'.repeat(64),
      reportKey: '20261216000000000-profile-12345678',
      workspace: '/workspace',
    })
    expect(html).toContain('data-data-quality-tool="data_profile"')
    expect(html).toContain('dirty.csv')
    expect(html).toContain('label.rows: 10')
    expect(html).toContain('91.4%')
    expect(html).toContain('label.reportKey')
    expect(html).toContain('/workspace')
  })

  it('renders clean, verify, and report cards', () => {
    const clean = render('data_clean', {
      kind: 'data-clean',
      dataset: 'dirty.csv',
      inputRows: 10,
      outputRows: 8,
      removedRows: 2,
      ruleCount: 3,
      outputPath: 'clean.csv',
      dryRun: false,
      replaced: true,
      outputSha256: 'b'.repeat(64),
      reportKey: '20261216000000000-clean-12345678',
    })
    expect(clean).toContain('clean.csv')
    expect(clean).toContain('label.replaced')
    expect(clean).toContain('8')

    const verify = render('data_verify', {
      kind: 'data-verify',
      dataset: 'dirty.csv',
      passed: false,
      rows: 10,
      ruleTotal: 2,
      ruleFailed: 1,
      expectationTotal: 3,
      expectationFailed: 1,
      schemaPassed: false,
      schemaChecks: { passed: 1, total: 2 },
      reportKey: '20261216000000000-verify-12345678',
    })
    expect(verify).toContain('label.checks: 1/2')
    expect(verify).toContain('label.rules: 1/2')

    const report = render('data_report', {
      kind: 'data-report',
      records: [{ key: 'k1', kind: 'profile', dataset: 'dirty.csv', at: 0, workspace: '/workspace' }],
      totalRecords: 1,
      htmlPath: 'reports/k1.html',
      htmlBytes: 123,
      key: 'k1',
      reportKind: 'profile',
    })
    expect(report).toContain('k1')
    expect(report).toContain('reports/k1.html')
    expect(report).toContain('label.bytes: 123')
  })

  it('falls back to the tool text when metadata is absent', () => {
    const html = render('data_profile', undefined, 'legacy tool text with full evidence')
    expect(html).toContain('data-data-quality-tool="data_profile"')
    expect(html).toContain('legacy tool text with full evidence')
    expect(html).not.toContain('"kind":"data-profile"')
  })

  it('tolerates a legacy report metadata shape without a records array', () => {
    const html = render('data_report', { kind: 'data-report' }, 'legacy report text')
    expect(html).toContain('data_report')
    expect(html).toContain('label.noRecords')
  })

  it('handles an older/partial profile metadata shape without throwing', () => {
    const html = render('data_profile', { kind: 'data-profile', dataset: 'dirty.csv' })
    expect(html).toContain('data_profile')
    expect(html).toContain('dirty.csv')
  })
})
