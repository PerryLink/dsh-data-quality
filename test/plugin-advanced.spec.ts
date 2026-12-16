/**
 * Integration tests for the 0.3.0 upgrade surface: working-directory moves,
 * workspace-identified reports, schema gates, expectations, report export and
 * comparison, gzip/Office inputs, commands/skill, structured errors, and
 * presentation metadata.
 * @module dsh-data-quality/test/plugin-advanced
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { gzipSync } from 'node:zlib'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Service } from '@deepseek-ai/cordis'
import { SandboxPolicyService, setSandboxMode } from '@deepseek-ai/dsh-sandbox-policy'
import { SessionId } from '@deepseek-ai/dsh-session'
import { createLive, mountBase, runTool, unmountBase, DIRTY_CSV, type BaseHarness } from './harness.ts'
import type { CleanRunReport } from '../src/service.ts'
import type { ProfileReport } from '../src/profile.ts'
import type { VerifyReport } from '../src/verify.ts'
import type { ReportRecord } from '../src/store.ts'
import { dataQualityDomainSpec } from '../src/store.ts'

const fibers: Array<{ dispose(): Promise<void> }> = []
const bases: BaseHarness[] = []

afterEach(async () => {
  await Promise.all(fibers.splice(0).map((fiber) => fiber.dispose()))
  await Promise.all(bases.splice(0).map((base) => unmountBase(base)))
  vi.restoreAllMocks()
})

async function mountPlugin(base: BaseHarness, config: Record<string, unknown> = {}) {
  const plugin = await import('../src/index.ts')
  const fiber = await base.ctx.plugin(plugin as never, config as never)
  fibers.push(fiber)
  return fiber
}

async function seedDirty(base: BaseHarness): Promise<void> {
  await writeFile(path.join(base.workspace, 'dirty.csv'), DIRTY_CSV)
}

async function readReport(base: BaseHarness, key: string): Promise<ReportRecord | undefined> {
  const domain = base.ctx.storageDomain.get(dataQualityDomainSpec.name)
  return domain?.table('reports').get(key) as ReportRecord | undefined
}

async function runCommand(base: BaseHarness, line: string): Promise<{ kind: string; text?: string } | undefined> {
  const execution = await base.ctx.commands.execute(base.agent, line, [], new AbortController().signal)
  return execution?.result
}

describe('working directory moves', () => {
  it('resolves data files against the current session directory after a move', async () => {
    const base = await mountBase('dq-move')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const child = path.join(base.workspace, 'child')
    await mkdir(child)
    await writeFile(path.join(child, 'moved.csv'), 'a,b\n1,x\n')
    base.session.append('workspace-root/change', { cwd: child })
    expect(base.ctx.workingDirectory.get(base.session)).toBe(child)
    const result = await runTool(base, 'data_profile', { path: 'moved.csv' })
    expect(result.isError).toBe(false)
    if (result.isError) return
    expect((result.value as unknown as ProfileReport).workspace).toBe(child)
  })
})

describe('schema contracts and quality gates', () => {
  it('scores a custom schema and exposes source identity', async () => {
    const base = await mountBase('dq-schema-profile')
    bases.push(base)
    await mountPlugin(base)
    await writeFile(path.join(base.workspace, 's.csv'), 'code,nav,side\nA,1.5,BUY\nB,2,SELL\n')
    const result = await runTool(base, 'data_profile', {
      path: 's.csv',
      schema: {
        columns: {
          code: { type: 'string', unique: true, pattern: '^[A-Z]+$' },
          nav: { type: 'number', nullable: false, min: 0 },
          side: { type: 'string', enum: ['BUY', 'SELL'] },
        },
        allowExtraColumns: true,
      },
    })
    expect(result.isError).toBe(false)
    if (result.isError) return
    const report = result.value as unknown as ProfileReport
    const accuracy = report.scorecard.dimensions.find((dimension) => dimension.name === 'accuracy')
    expect(accuracy?.score).toBe(1)
    expect(accuracy?.note).toContain('schema checks passed')
    expect(report.schemaSha256).toMatch(/^[0-9a-f]{64}$/)
    expect(report.source?.sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(report.workspace).toBe(base.workspace)
  })

  it('verifies a schema alone (no rules) and reports violations as passed:false', async () => {
    const base = await mountBase('dq-schema-verify')
    bases.push(base)
    await mountPlugin(base)
    await writeFile(path.join(base.workspace, 's.csv'), 'code,nav,side,extra\nA,1,BUY,x\nA,-1,MAYBE,y\n')
    const result = await runTool(base, 'data_verify', {
      path: 's.csv',
      schema: {
        allowExtraColumns: false,
        columns: {
          code: { type: 'string', unique: true },
          nav: { type: 'number', nullable: false, min: 0 },
          side: { type: 'string', enum: ['BUY', 'SELL'] },
        },
      },
    })
    expect(result.isError).toBe(false)
    if (result.isError) return
    const report = result.value as unknown as VerifyReport
    expect(report.passed).toBe(false)
    expect(report.rules).toEqual([])
    expect(report.schema?.passed).toBe(false)
    expect(report.schema?.checks.some((check) => check.check === 'extra-column')).toBe(true)
    expect(report.schema?.checks.some((check) => check.check === 'unique' && check.column === 'code')).toBe(true)
    expect(report.reportKey).toMatch(/^\d{17}-verify-[0-9a-f]{8}$/)
  })

  it('reconciles threshold expectations for new metrics', async () => {
    const base = await mountBase('dq-gates')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const result = await runTool(base, 'data_verify', {
      path: 'dirty.csv',
      rules: [],
      expectations: [
        { metric: 'rowCount', expected: 10 },
        { metric: 'columnCount', expected: 6 },
        { metric: 'missingRate', column: 'nav', expected: 0.1, comparator: '<=' },
        { metric: 'missingRate', column: 'nav', expected: 0.1, comparator: '==' },
        { metric: 'duplicateRate', expected: 0.1 },
        { metric: 'distinctCount', column: 'fund_code', expected: 8 },
        { metric: 'schemaConformance', expected: 0.9, comparator: '>=' },
      ],
      schema: {
        columns: {
          fund_code: { type: 'string' },
          nav: { type: 'number' },
        },
      },
    })
    expect(result.isError).toBe(false)
    if (result.isError) return
    const report = result.value as unknown as VerifyReport
    const outcomes = report.expectations.map((entry) => entry.passed)
    expect(outcomes.slice(0, 5)).toEqual([true, true, true, true, true])
    expect(outcomes.slice(5)).toEqual([true, true])
  })

  it('rejects conflicting schema options and malformed schema files', async () => {
    const base = await mountBase('dq-schema-errors')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    await writeFile(path.join(base.workspace, 'bad.schema.json'), '{nope')
    await writeFile(path.join(base.workspace, 'good.schema.json'), JSON.stringify({ columns: { fund_code: { type: 'string' } } }))
    const both = await runTool(base, 'data_profile', { path: 'dirty.csv', industryPreset: 'fund', schema: { columns: { fund_code: { type: 'string' } } } })
    expect(both.isError).toBe(true)
    const bad = await runTool(base, 'data_verify', { path: 'dirty.csv', schemaPath: 'bad.schema.json' })
    expect(bad.isError).toBe(true)
    if (!bad.isError) return
    expect(bad.error.info?.code).toBe('SCHEMA_INVALID')
    const ok = await runTool(base, 'data_verify', { path: 'dirty.csv', schemaPath: 'good.schema.json' })
    expect(ok.isError).toBe(false)
  })

  it('rejects both schema selectors, non-JSON schema paths, and missing schema files', async () => {
    const base = await mountBase('dq-schema-selectors')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const both = await runTool(base, 'data_verify', {
      path: 'dirty.csv',
      schema: { columns: { fund_code: { type: 'string' } } },
      schemaPath: 'good.schema.json',
    })
    expect(both.isError).toBe(true)
    if (!both.isError) return
    expect(both.error.info?.code).toBe('INVALID_REQUEST')
    const notJson = await runTool(base, 'data_verify', { path: 'dirty.csv', schemaPath: 'dirty.csv' })
    expect(notJson.isError).toBe(true)
    if (!notJson.isError) return
    expect(notJson.error.info?.code).toBe('SCHEMA_INVALID')
    const missing = await runTool(base, 'data_verify', { path: 'dirty.csv', schemaPath: 'missing.schema.json' })
    expect(missing.isError).toBe(true)
    if (!missing.isError) return
    expect(missing.error.info?.code).toBe('SCHEMA_NOT_FOUND')
  })
})

describe('report identity, queries, and retention', () => {
  it('stamps workspace, source hash, schemaVersion, and a stable report key', async () => {
    const base = await mountBase('dq-identity')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const first = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    expect(first.isError).toBe(false)
    if (first.isError) return
    const value = first.value as unknown as ProfileReport
    const record = await readReport(base, value.reportKey as string)
    expect(record).toMatchObject({
      kind: 'profile',
      dataset: 'dirty.csv',
      workspace: base.workspace,
      schemaVersion: 1,
    })
    expect(record?.sourceSha256).toMatch(/^[0-9a-f]{64}$/)
    expect(record?.report.workspace).toBe(base.workspace)
    expect(record?.report.source).toBeDefined()
  })

  it('separates two runs at the same millisecond with sequence identity', async () => {
    const base = await mountBase('dq-sequence')
    bases.push(base)
    vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 11, 16, 1, 2, 3, 4))
    await mountPlugin(base)
    await seedDirty(base)
    const first = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    const second = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    expect(first.isError).toBe(false)
    expect(second.isError).toBe(false)
    if (first.isError || second.isError) return
    expect((first.value as unknown as ProfileReport).reportKey).not.toBe((second.value as unknown as ProfileReport).reportKey)
    const listing = await base.ctx.dataQuality.listReports('profile', { workspace: base.workspace })
    expect(listing).toHaveLength(2)
  })

  it('filters reports by workspace, dataset, time, order, and pagination', async () => {
    const base = await mountBase('dq-filter')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    await writeFile(path.join(base.workspace, 'other.csv'), 'a\n1\n')
    const first = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    const second = await runTool(base, 'data_profile', { path: 'other.csv' })
    expect(first.isError).toBe(false)
    expect(second.isError).toBe(false)
    const all = await base.ctx.dataQuality.listReports('profile', { workspace: base.workspace, order: 'desc' })
    expect(all.map((record) => record.dataset)).toEqual(['other.csv', 'dirty.csv'])
    expect(await base.ctx.dataQuality.listReports('profile', { workspace: '/not-this-workspace' })).toEqual([])
    expect(await base.ctx.dataQuality.listReports('profile', { dataset: 'dirty.csv' })).toHaveLength(1)
    expect(await base.ctx.dataQuality.listReports('profile', { workspace: base.workspace, limit: 1, offset: 1 })).toHaveLength(1)
    expect(await base.ctx.dataQuality.listReports('profile', { since: Date.now() + 86_400_000 })).toEqual([])
    await expect(base.ctx.dataQuality.listReports('profile', { limit: -1 })).rejects.toThrowError(/limit/)
  })

  it('keeps the same relative dataset separate across two workspace sessions', async () => {
    const base = await mountBase('dq-multi-workspace')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const secondWorkspace = path.join(base.workspace, 'second')
    await mkdir(secondWorkspace)
    await writeFile(path.join(secondWorkspace, 'dirty.csv'), DIRTY_CSV)
    const secondSession = createLive(base.ctx, SessionId('dq-multi-workspace-second'), { meta: { cwd: secondWorkspace } })
    const secondAgent = { ...base.agent, session: secondSession } as never
    const first = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    const second = await runTool(base, 'data_profile', { path: 'dirty.csv' }, secondAgent)
    expect(first.isError).toBe(false)
    expect(second.isError).toBe(false)
    if (first.isError || second.isError) return
    const firstValue = first.value as unknown as ProfileReport
    const secondValue = second.value as unknown as ProfileReport
    expect(firstValue.workspace).toBe(base.workspace)
    expect(secondValue.workspace).toBe(secondWorkspace)
    expect(firstValue.reportKey).not.toBe(secondValue.reportKey)
    expect((await base.ctx.dataQuality.listReports('profile', { workspace: base.workspace })).map((record) => record.workspace)).toEqual([base.workspace])
    expect((await base.ctx.dataQuality.listReports('profile', { workspace: secondWorkspace })).map((record) => record.workspace)).toEqual([secondWorkspace])
    const byWorkspace = await runTool(base, 'data_report', { kind: 'profile', workspace: secondWorkspace }, secondAgent)
    expect(byWorkspace.isError).toBe(false)
    if (byWorkspace.isError) return
    expect((byWorkspace.value as { records: Array<{ workspace?: string }> }).records.map((record) => record.workspace)).toEqual([secondWorkspace])
  })

  it('keeps the configured number of reports per kind', async () => {
    const base = await mountBase('dq-retention')
    bases.push(base)
    await mountPlugin(base, { maxReportsPerKind: 2 })
    await seedDirty(base)
    for (let index = 0; index < 3; index += 1) {
      const result = await runTool(base, 'data_profile', { path: 'dirty.csv' })
      expect(result.isError).toBe(false)
    }
    expect(await base.ctx.dataQuality.listReports('profile')).toHaveLength(2)
  })

  it('rejects invalid report queries, storage-disabled reads, and non-profile comparisons', async () => {
    const base = await mountBase('dq-report-errors')
    bases.push(base)
    await mountPlugin(base, { storeReports: false })
    await expect(base.ctx.dataQuality.listReports('profile')).rejects.toMatchObject({ code: 'REPORT_STORAGE_DISABLED' })
    await expect(base.ctx.dataQuality.getReport('20260101000000000-profile-00000000')).rejects.toMatchObject({ code: 'REPORT_STORAGE_DISABLED' })
    const enabledBase = await mountBase('dq-report-errors-enabled')
    bases.push(enabledBase)
    await mountPlugin(enabledBase)
    await seedDirty(enabledBase)
    await expect(enabledBase.ctx.dataQuality.listReports('nope' as never)).rejects.toMatchObject({ code: 'REPORT_QUERY_INVALID' })
    await expect(enabledBase.ctx.dataQuality.listReports('profile', { offset: -1 })).rejects.toMatchObject({ code: 'REPORT_QUERY_INVALID' })
    await expect(enabledBase.ctx.dataQuality.listReports('profile', { order: 'down' as never })).rejects.toMatchObject({ code: 'REPORT_QUERY_INVALID' })
    await expect(enabledBase.ctx.dataQuality.listReports('profile', { since: Number.NaN })).rejects.toMatchObject({ code: 'REPORT_QUERY_INVALID' })
    const verify = await runTool(enabledBase, 'data_verify', { path: 'dirty.csv', rules: [{ rule: 'not-null', column: 'fund_code' }] })
    if (verify.isError) return
    const verifyKey = (verify.value as unknown as VerifyReport).reportKey as string
    await expect(enabledBase.ctx.dataQuality.compareReports(verifyKey, verifyKey)).rejects.toMatchObject({ code: 'REPORT_COMPARE_INVALID' })
  })
})

describe('HTML export and report comparison', () => {
  it('writes HTML files for verify and citations reports', async () => {
    const base = await mountBase('dq-html')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const verify = await runTool(base, 'data_verify', { path: 'dirty.csv', rules: [{ rule: 'not-null', column: 'fund_code' }] })
    expect(verify.isError).toBe(false)
    if (verify.isError) return
    const verifyKey = (verify.value as unknown as VerifyReport).reportKey as string
    const htmlFile = await runTool(base, 'data_report', { key: verifyKey, format: 'html', outputPath: 'reports/verify.html' })
    expect(htmlFile.isError).toBe(false)
    if (htmlFile.isError) return
    expect((htmlFile.value as { htmlPath?: string }).htmlPath).toBe('reports/verify.html')
    const verifyHtml = await readFile(path.join(base.workspace, 'reports/verify.html'), 'utf8')
    expect(verifyHtml).toContain('Verification: dirty.csv')
    expect(verifyHtml).toContain('Rule results')

    await base.ctx.dataQuality.verifyCitationsIn(base.workspace, { dataset: 'dirty.csv', citations: [{ id: 'c1', path: 'rows[0].fund_code', value: 'FUND001' }] })
    const citations = await base.ctx.dataQuality.listReports('citations')
    expect(citations).toHaveLength(1)
    const inline = await runTool(base, 'data_report', { key: citations[0]?.key, format: 'html' })
    expect(inline.isError).toBe(false)
    if (inline.isError) return
    expect((inline.value as { html?: string }).html).toContain('Citation check')
  })

  it('compares two profile reports and updates the command diff output', async () => {
    const base = await mountBase('dq-compare')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const first = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    await writeFile(path.join(base.workspace, 'dirty.csv'), 'fund_code,fund_name\n1,A\n2,B\n')
    const second = await runTool(base, 'data_profile', { path: 'dirty.csv', industryPreset: 'fund' })
    if (first.isError || second.isError) return
    const beforeKey = (first.value as unknown as ProfileReport).reportKey as string
    const afterKey = (second.value as unknown as ProfileReport).reportKey as string
    const comparison = await base.ctx.dataQuality.compareReports(beforeKey, afterKey)
    expect(comparison).toMatchObject({ beforeReportKey: beforeKey, afterReportKey: afterKey, columnCountDelta: -4, rowCountDelta: -8 })
    expect(comparison.removedColumns).toEqual(['currency', 'holding_value', 'nav', 'nav_date'])
    expect(comparison.typeChanges.length).toBeGreaterThan(0)
    const command = await runCommand(base, `/data-quality diff ${beforeKey} ${afterKey}`)
    expect(command?.kind).toBe('success')
    expect(command?.text).toContain('added columns')
  })
})

describe('gzip, Office bridge, and write policy', () => {
  it('reads and writes gzip datasets and honors ifExists', async () => {
    const base = await mountBase('dq-gzip')
    bases.push(base)
    await mountPlugin(base)
    await writeFile(path.join(base.workspace, 'dirty.csv.gz'), gzipSync(Buffer.from(DIRTY_CSV, 'utf8')))
    const profile = await runTool(base, 'data_profile', { path: 'dirty.csv.gz' })
    expect(profile.isError).toBe(false)
    if (profile.isError) return
    expect((profile.value as unknown as ProfileReport).source).toMatchObject({ compressed: true, format: 'csv', extension: '.csv.gz' })
    const clean = await runTool(base, 'data_clean', { path: 'dirty.csv.gz', rules: [{ rule: 'trim' }], outputPath: 'out/clean.csv.gz' })
    expect(clean.isError).toBe(false)
    if (clean.isError) return
    const report = clean.value as unknown as CleanRunReport
    expect(report.outputSource?.compressed).toBe(true)
    expect(report.replaced).toBe(false)
    const raw = await readFile(path.join(base.workspace, 'out/clean.csv.gz'))
    expect(raw.subarray(0, 2).toString('hex')).toBe('1f8b')
    const conflict = await runTool(base, 'data_clean', { path: 'dirty.csv.gz', rules: [{ rule: 'trim' }], outputPath: 'out/clean.csv.gz', ifExists: 'fail' })
    expect(conflict.isError).toBe(true)
    if (!conflict.isError) return
    expect(conflict.error.info?.code).toBe('OUTPUT_CONFLICT')
    const overwrite = await runTool(base, 'data_clean', { path: 'dirty.csv.gz', rules: [{ rule: 'trim' }], outputPath: 'out/clean.csv.gz', ifExists: 'overwrite' })
    expect(overwrite.isError).toBe(false)
    if (overwrite.isError) return
    expect((overwrite.value as unknown as CleanRunReport).replaced).toBe(true)
  })

  it('serializes json/jsonl/tsv output and rejects invalid output targets', async () => {
    const base = await mountBase('dq-outputs')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    for (const [outputPath, expected] of [['out.json', '['], ['out.jsonl', '{'], ['out.tsv', 'fund_code\t']] as const) {
      const result = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath })
      expect(result.isError, outputPath).toBe(false)
      expect(await readFile(path.join(base.workspace, outputPath), 'utf8')).toContain(expected)
    }
    const same = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'dirty.csv' })
    expect(same.isError).toBe(true)
    if (!same.isError) return
    expect(same.error.info?.code).toBe('OUTPUT_CONFLICT')
    const office = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'out.xlsx' })
    expect(office.isError).toBe(true)
    if (!office.isError) return
    expect(office.error.info?.code).toBe('INVALID_REQUEST')
    await expect(base.ctx.dataQuality.cleanDataset({
      dataset: 'dirty.csv', rules: [{ rule: 'trim' }], workspace: base.workspace, ifExists: 'nope' as never,
    })).rejects.toMatchObject({ code: 'INVALID_REQUEST' })
  })

  it('refuses data_clean writes in a real read-only sandbox session', async () => {
    const base = await mountBase('dq-readonly')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    await base.ctx.plugin(SandboxPolicyService as never, { mode: 'workspace-write', workspaceRoot: base.workspace } as never)
    setSandboxMode(base.session, 'read-only')
    const refused = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'blocked.csv' })
    expect(refused.isError).toBe(true)
    if (!refused.isError) return
    expect(refused.error.info?.code).toBe('SANDBOX_DENIED')
    await expect(readFile(path.join(base.workspace, 'blocked.csv'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
    setSandboxMode(base.session, 'workspace-write')
    const allowed = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'blocked.csv' })
    expect(allowed.isError).toBe(false)
  })

  it('converts an Office workbook through the optional officeKit bridge and rejects it without one', async () => {
    const base = await mountBase('dq-office')
    bases.push(base)
    await writeFile(path.join(base.workspace, 'book.xlsx'), 'dummy-workbook')
    await mountPlugin(base)
    const missing = await runTool(base, 'data_profile', { path: 'book.xlsx' })
    expect(missing.isError).toBe(true)
    if (!missing.isError) return
    expect(missing.error.info?.code).toBe('OFFICE_UNAVAILABLE')
    const methods: Array<{ extension: string; format: string; sheet?: string }> = []
    class FakeOfficeKit extends Service {
      constructor(ctx: ConstructorParameters<typeof Service>[0]) {
        super(ctx, 'officeKit')
      }
      async convertTo(request: { extension: string; format: string; sheet?: string; source: { read(signal: AbortSignal, maxBytes: number): Promise<{ bytes: Uint8Array; version: string }> }; output: { owner: string; name: string } }) {
        methods.push({ extension: request.extension, format: request.format, ...(request.sheet === undefined ? {} : { sheet: request.sheet }) })
        await request.source.read(new AbortController().signal, 1024 * 1024)
        const out = path.join(base.workspace, 'converted.csv')
        await writeFile(out, 'code,val\nA,1\nB,2\n')
        return { path: out, bytes: 20 }
      }
    }
    await base.ctx.plugin(FakeOfficeKit as never, {} as never)
    const result = await runTool(base, 'data_profile', { path: 'book.xlsx', sheet: 'Data' })
    expect(result.isError).toBe(false)
    if (result.isError) return
    const report = result.value as unknown as ProfileReport
    expect(report.rowCount).toBe(2)
    expect(report.source?.conversion).toMatchObject({ format: 'csv', sheet: 'Data', label: 'xlsx->csv' })
    expect(methods).toEqual([{ extension: 'xlsx', format: 'csv', sheet: 'Data' }])
    const citations = await base.ctx.dataQuality.verifyCitationsIn(base.workspace, {
      dataset: 'book.xlsx',
      citations: [{ id: 'c1', path: 'rows[0].code', value: 'A' }],
    }, { sheet: 'Data' })
    expect(citations.results[0]?.status).toBe('verified')
  })
})

describe('commands, skill, structured errors, and presentation metadata', () => {
  it('registers the workflow skill and the /data-quality command', async () => {
    const base = await mountBase('dq-surface')
    bases.push(base)
    await mountPlugin(base)
    const skill = await base.ctx.skills.get('data-quality-workflow', { cwd: base.workspace })
    expect(skill?.content).toContain('data_profile')
    expect(skill?.content).toContain('tools.data_clean')
    expect(skill?.content).toContain('tools.data_verify')
    expect(skill?.content).toContain('local host workspace')
    for (const name of ['data_profile', 'data_clean', 'data_verify', 'data_report']) {
      expect(base.ctx.tools.get(name)?.description, name).toContain('local-host')
    }
    expect(base.ctx.commands.find(base.agent, 'data-quality')?.name).toBe('data-quality')
    const help = await runCommand(base, '/data-quality help')
    expect(help?.kind).toBe('success')
    expect(help?.text).toContain('list [kind]')
  })

  it('lists, shows, exports, and errors through the command surface', async () => {
    const base = await mountBase('dq-command')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const profile = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    if (profile.isError) return
    const key = (profile.value as unknown as ProfileReport).reportKey as string
    const latest = await runCommand(base, '/data-quality latest profile')
    expect(latest?.kind).toBe('success')
    expect(latest?.text).toContain(key)
    const show = await runCommand(base, `/data-quality show ${key}`)
    expect(show?.text).toContain('rows=10')
    const listed = await runCommand(base, '/data-quality list')
    expect(listed?.text).toContain(key)
    const html = await runCommand(base, `/data-quality html ${key} reports/one.html`)
    expect(html?.kind).toBe('success')
    expect(await readFile(path.join(base.workspace, 'reports/one.html'), 'utf8')).toContain('Data profile')
    expect((await runCommand(base, '/data-quality show nope'))?.kind).toBe('error')
    expect((await runCommand(base, '/data-quality list nope'))?.kind).toBe('error')
    expect((await runCommand(base, '/data-quality nope'))?.kind).toBe('error')
    expect((await runCommand(base, '/data-quality html'))?.kind).toBe('error')
    expect((await runCommand(base, '/data-quality diff one'))?.kind).toBe('error')
  })

  it('summarizes every report kind and the default HTML command path', async () => {
    const base = await mountBase('dq-command-kinds')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const profile = await runTool(base, 'data_profile', {
      path: 'dirty.csv',
      schema: { columns: { fund_code: { type: 'string' }, nav: { type: 'number' } } },
    })
    if (profile.isError) return
    const { reportKey: profileKey } = profile.value as unknown as ProfileReport
    const clean = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'clean.csv' })
    if (clean.isError) return
    const { reportKey: cleanKey } = clean.value as unknown as CleanRunReport
    const cleanAgain = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'clean.csv' })
    if (cleanAgain.isError) return
    const { reportKey: cleanAgainKey } = cleanAgain.value as unknown as CleanRunReport
    const cleanDiffKey = (await base.ctx.dataQuality.listReports('clean-diff'))[0]?.key as string
    const verify = await runTool(base, 'data_verify', {
      path: 'dirty.csv',
      rules: [{ rule: 'not-null', column: 'nav' }],
      expectations: [
        { metric: 'rowCount', expected: 99 },
        { metric: 'schemaConformance', expected: 0.9, comparator: '<=' },
      ],
      schema: { columns: { fund_code: { type: 'string' }, nav: { type: 'number' } } },
    })
    if (verify.isError) return
    const { reportKey: verifyKey } = verify.value as unknown as VerifyReport
    const verifyNoSchema = await runTool(base, 'data_verify', { path: 'dirty.csv', rules: [{ rule: 'not-null', column: 'fund_code' }] })
    if (verifyNoSchema.isError) return
    const { reportKey: verifyNoSchemaKey } = verifyNoSchema.value as unknown as VerifyReport
    await base.ctx.dataQuality.verifyCitationsIn(base.workspace, { dataset: 'dirty.csv', citations: [] })
    const citationKey = (await base.ctx.dataQuality.listReports('citations'))[0]?.key as string
    for (const key of [profileKey as string, cleanKey as string, cleanAgainKey as string, cleanDiffKey, verifyKey as string, verifyNoSchemaKey as string, citationKey]) {
      const result = await runCommand(base, `/data-quality show ${key}`)
      expect(result?.kind).toBe('success')
      expect(result?.text).toContain(key)
    }
    const latest = await runCommand(base, '/data-quality latest')
    expect(latest?.kind).toBe('success')
    const defaultHtml = await runCommand(base, `/data-quality html ${profileKey}`)
    expect(defaultHtml?.kind).toBe('success')
    await expect(readFile(path.join(base.workspace, 'data-quality', `${profileKey}.html`), 'utf8')).resolves.toContain('Data profile')
    expect((await runCommand(base, '/data-quality show'))?.kind).toBe('error')
    expect((await runCommand(base, '/data-quality latest nope'))?.kind).toBe('error')
  })

  it('exposes structured HarnessError codes through the tool pipeline', async () => {
    const base = await mountBase('dq-errors')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const clean = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim', columns: ['nope'] }] })
    expect(clean.isError).toBe(true)
    if (!clean.isError) return
    expect(clean.error.info).toMatchObject({ name: 'CleanRuleError', code: 'INVALID_CLEAN_RULE' })
    const verify = await runTool(base, 'data_verify', { path: 'dirty.csv', rules: [{ rule: 'not-null', column: 'fund_code' }], expectations: [{ metric: 'rowCount', expected: 10 }] })
    expect(verify.isError).toBe(false)
    const invalid = await runTool(base, 'data_verify', { path: 'dirty.csv', rules: [{ rule: 'not-null', column: 'nope' }] })
    expect(invalid.isError).toBe(true)
    if (!invalid.isError) return
    expect(invalid.error.info).toMatchObject({ name: 'VerifyRuleError', code: 'INVALID_VERIFY_RULE' })
    const missing = await runTool(base, 'data_profile', { path: 'nope.csv' })
    expect(missing.isError).toBe(true)
    if (!missing.isError) return
    expect(missing.error.info).toMatchObject({ name: 'DatasetError', code: 'not-found' })
  })

  it('publishes compact presentation metadata for all four tools', async () => {
    const base = await mountBase('dq-meta')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const profile = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    expect(profile.isError).toBe(false)
    if (profile.isError) return
    expect(profile.meta).toMatchObject({ kind: 'data-profile', dataset: 'dirty.csv', rows: 10, columns: 6 })
    const clean = await runTool(base, 'data_clean', { path: 'dirty.csv', rules: [{ rule: 'trim' }], outputPath: 'clean.csv' })
    expect(clean.isError).toBe(false)
    if (clean.isError) return
    expect(clean.meta).toMatchObject({ kind: 'data-clean', inputRows: 10, outputRows: 10, outputPath: 'clean.csv' })
    const verify = await runTool(base, 'data_verify', { path: 'clean.csv', rules: [{ rule: 'not-null', column: 'fund_code' }] })
    expect(verify.isError).toBe(false)
    if (verify.isError) return
    expect(verify.meta).toMatchObject({ kind: 'data-verify', passed: true })
    const report = await runTool(base, 'data_report', { kind: 'profile' })
    expect(report.isError).toBe(false)
    if (report.isError) return
    expect(report.meta).toMatchObject({ kind: 'data-report' })
    expect(base.ctx.tools.get('data_profile')?.isConcurrencySafe?.({ path: 'x.csv' })).toBe(true)
    expect(base.ctx.tools.get('data_clean')?.isConcurrencySafe?.({ path: 'x', rules: [] })).toBe(true)
    expect(base.ctx.tools.get('data_clean')?.isConcurrencySafe?.({ path: 'x', rules: [], outputPath: 'y' })).toBe(false)
  })

  it('validates data_report query options and filters through the tool', async () => {
    const base = await mountBase('dq-report-options')
    bases.push(base)
    await mountPlugin(base)
    await seedDirty(base)
    const profile = await runTool(base, 'data_profile', { path: 'dirty.csv' })
    if (profile.isError) return
    const key = (profile.value as unknown as ProfileReport).reportKey as string
    for (const args of [{}, { key, kind: 'profile' }, { kind: 'profile', format: 'html' }]) {
      const result = await runTool(base, 'data_report', args)
      expect(result.isError).toBe(true)
    }
    const badSince = await runTool(base, 'data_report', { kind: 'profile', since: 'not-a-date' })
    expect(badSince.isError).toBe(true)
    if (!badSince.isError) return
    expect(badSince.error.info?.code).toBe('REPORT_QUERY_INVALID')
    const keyWithJson = await runTool(base, 'data_report', { key, format: 'json', outputPath: 'x.html' })
    expect(keyWithJson.isError).toBe(true)
    const kindWithOutput = await runTool(base, 'data_report', { kind: 'profile', outputPath: 'x.html' })
    expect(kindWithOutput.isError).toBe(true)
    const filtered = await runTool(base, 'data_report', {
      kind: 'profile',
      dataset: 'dirty.csv',
      workspace: base.workspace,
      since: '2020-01-01T00:00:00.000Z',
      limit: 1,
      offset: 0,
      order: 'desc',
      includeReports: true,
    })
    expect(filtered.isError).toBe(false)
    if (filtered.isError) return
    expect((filtered.value as { records: unknown[] }).records).toHaveLength(1)
  })
})

describe('citation service compatibility', () => {
  it('verifies citations against an explicit workspace and keeps the frozen surface', async () => {
    const base = await mountBase('dq-citation-ws')
    bases.push(base)
    await mountPlugin(base, { workspaceRoot: base.workspace })
    await seedDirty(base)
    const result = await base.ctx.dataQuality.verifyCitationsIn(base.workspace, {
      dataset: 'dirty.csv',
      citations: [{ id: 'c1', path: 'rows[0].fund_code', value: 'FUND001' }],
    })
    expect(result.results[0]?.status).toBe('verified')
    const legacy = await base.ctx.dataQuality.verifyCitations({ dataset: 'dirty.csv', citations: [] })
    expect(legacy.results).toEqual([])
  })
})
