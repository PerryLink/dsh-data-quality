/**
 * Durable, replay-safe presentation projections for the Web client tool
 * cards. These objects are persisted on `tool/result.meta`; they contain only
 * lossless JSON and never perform I/O. The browser card reads them through the
 * keyed `tool.call.toolview` slot and opens recorded workspace paths.
 * @module dsh-data-quality/presentation
 */

import type { ProfileReport } from './profile.ts'
import type { CleanRunReport, DataReportValue } from './service.ts'
import type { VerifyReport } from './verify.ts'
import type { JsonValue } from '@deepseek-ai/dsh-util-values'

/** Compact data-profile card projection. */
export interface ProfilePresentationMeta {
  readonly kind: 'data-profile'
  readonly dataset: string
  readonly workspace?: string
  readonly rows: number
  readonly columns: number
  readonly duplicateRows: number
  readonly sampled: boolean
  readonly overall: number | null
  readonly weightedOverall: number | null
  readonly dimensions: Array<{ readonly name: string; readonly score: number | null }>
  readonly schemaSha256?: string
  readonly sourceSha256?: string
  readonly reportKey?: string
}

/** Compact data-clean card projection. */
export interface CleanPresentationMeta {
  readonly kind: 'data-clean'
  readonly dataset: string
  readonly workspace?: string
  readonly inputRows: number
  readonly outputRows: number
  readonly removedRows: number
  readonly ruleCount: number
  readonly dryRun: boolean
  readonly outputPath?: string
  readonly replaced?: boolean
  readonly outputSha256?: string
  readonly sourceSha256?: string
  readonly reportKey?: string
}

/** Compact data-verify card projection. */
export interface VerifyPresentationMeta {
  readonly kind: 'data-verify'
  readonly dataset: string
  readonly workspace?: string
  readonly passed: boolean
  readonly rows: number
  readonly ruleTotal: number
  readonly ruleFailed: number
  readonly expectationTotal: number
  readonly expectationFailed: number
  readonly schemaPassed?: boolean
  readonly schemaChecks?: { readonly passed: number; readonly total: number }
  readonly schemaSha256?: string
  readonly sourceSha256?: string
  readonly reportKey?: string
}

/** Compact data-report card projection. */
export interface ReportPresentationMeta {
  readonly kind: 'data-report'
  readonly reportKind?: string
  readonly key?: string
  readonly format?: string
  readonly htmlPath?: string
  readonly htmlBytes?: number
  readonly records: Array<{
    readonly key: string
    readonly kind: string
    readonly dataset: string
    readonly at: number
    readonly workspace?: string
  }>
  readonly totalRecords: number
}

/** Convert a JSON value without retaining undefined members. */
function asJson(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue
}

/** Project one profile report. */
export function profilePresentationMeta(report: ProfileReport): ProfilePresentationMeta {
  return {
    kind: 'data-profile',
    dataset: report.dataset,
    ...(report.workspace === undefined ? {} : { workspace: report.workspace }),
    rows: report.rowCount,
    columns: report.columnCount,
    duplicateRows: report.duplicateRows,
    sampled: report.sampled,
    overall: report.scorecard.overall,
    weightedOverall: report.scorecard.weightedOverall,
    dimensions: report.scorecard.dimensions.map((dimension) => ({ name: dimension.name, score: dimension.score })),
    ...(report.schemaSha256 === undefined ? {} : { schemaSha256: report.schemaSha256 }),
    ...(report.source === undefined ? {} : { sourceSha256: report.source.sha256 }),
    ...(report.reportKey === undefined ? {} : { reportKey: report.reportKey }),
  }
}

/** Project one clean run. */
export function cleanPresentationMeta(report: CleanRunReport): CleanPresentationMeta {
  return {
    kind: 'data-clean',
    dataset: report.dataset,
    ...(report.workspace === undefined ? {} : { workspace: report.workspace }),
    inputRows: report.inputRows,
    outputRows: report.outputRows,
    removedRows: report.inputRows - report.outputRows,
    ruleCount: report.logs.length,
    dryRun: report.dryRun,
    ...(report.outputPath === undefined ? {} : { outputPath: report.outputPath }),
    ...(report.replaced === undefined ? {} : { replaced: report.replaced }),
    ...(report.outputSource === undefined ? {} : { outputSha256: report.outputSource.sha256 }),
    ...(report.source === undefined ? {} : { sourceSha256: report.source.sha256 }),
    ...(report.reportKey === undefined ? {} : { reportKey: report.reportKey }),
  }
}

/** Project one verify report. */
export function verifyPresentationMeta(report: VerifyReport): VerifyPresentationMeta {
  return {
    kind: 'data-verify',
    dataset: report.dataset,
    ...(report.workspace === undefined ? {} : { workspace: report.workspace }),
    passed: report.passed,
    rows: report.rowCount,
    ruleTotal: report.rules.length,
    ruleFailed: report.rules.filter((rule) => !rule.passed).length,
    expectationTotal: report.expectations.length,
    expectationFailed: report.expectations.filter((expectation) => !expectation.passed).length,
    ...(report.schema === undefined ? {} : {
      schemaPassed: report.schema.passed,
      schemaChecks: { passed: report.schema.passedChecks, total: report.schema.totalChecks },
    }),
    ...(report.schemaSha256 === undefined ? {} : { schemaSha256: report.schemaSha256 }),
    ...(report.source === undefined ? {} : { sourceSha256: report.source.sha256 }),
    ...(report.reportKey === undefined ? {} : { reportKey: report.reportKey }),
  }
}

/** Project one data_report result. */
export function reportPresentationMeta(value: DataReportValue): ReportPresentationMeta {
  const records = value.records.map((record) => ({
    key: record.key,
    kind: record.kind,
    dataset: record.dataset,
    at: record.at,
    ...(record.workspace === undefined ? {} : { workspace: record.workspace }),
  }))
  return {
    kind: 'data-report',
    ...(value.reportKind === undefined ? {} : { reportKind: value.reportKind }),
    ...(value.key === undefined ? {} : { key: value.key }),
    ...(value.format === undefined ? {} : { format: value.format }),
    ...(value.htmlPath === undefined ? {} : { htmlPath: value.htmlPath }),
    ...(value.htmlBytes === undefined ? {} : { htmlBytes: value.htmlBytes }),
    records: records.slice(0, 12),
    totalRecords: value.records.length,
  }
}

/** Convert a presentation projection into a lossless JSON value. */
export function presentationJson<T>(value: T): JsonValue {
  return asJson(value)
}

