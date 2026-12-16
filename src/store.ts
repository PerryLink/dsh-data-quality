/**
 * Durable report storage over the harness storage domain. The `data_quality`
 * domain keeps one record per profile/clean/verify/citations run, keyed by an
 * injected timestamp plus a path fingerprint, so reports survive a restart
 * and stay queryable without touching the session log.
 * @module dsh-data-quality/store
 */

import z from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { pathFingerprint } from './dataset.ts'

/** The persisted report kinds in display/canonical order. */
export const REPORT_KINDS = ['profile', 'clean', 'clean-diff', 'verify', 'citations'] as const

/** One persisted report kind. */
export type ReportKind = (typeof REPORT_KINDS)[number]

/** Zod schema of one persisted report record (durable-boundary validation). */
export const reportRecordSchema = z.object({
  kind: z.enum(REPORT_KINDS),
  at: z.number().int().nonnegative(),
  dataset: z.string(),
  report: z.record(z.string(), z.unknown()),
  workspace: z.string().optional(),
  sourceSha256: z.string().optional(),
  sourceBytes: z.number().int().nonnegative().optional(),
  schemaSha256: z.string().optional(),
  schemaVersion: z.number().int().nonnegative().optional(),
  sequence: z.number().int().nonnegative().optional(),
})

/** One persisted report record. */
export interface ReportRecord {
  readonly kind: ReportKind
  /** Injected run timestamp (epoch ms). */
  readonly at: number
  /** Workspace-relative dataset path as the caller gave it. */
  readonly dataset: string
  /** The full run report (profile/clean/verify/citations shape by `kind`). */
  readonly report: Record<string, unknown>
  /** Absolute workspace root this run was confined to, when known. */
  readonly workspace?: string | undefined
  /** SHA-256 of the source file bytes this run read, when known. */
  readonly sourceSha256?: string | undefined
  /** Byte length of that source file. */
  readonly sourceBytes?: number | undefined
  /** SHA-256 of the custom schema used by this run, when any. */
  readonly schemaSha256?: string | undefined
  /** Schema version stamped on the report payload. */
  readonly schemaVersion?: number | undefined
  /** Monotonic per-provider report sequence used to avoid same-ms key collisions. */
  readonly sequence?: number | undefined
}

/** A persisted report plus its storage key (the query surface's return value). */
export interface StoredReport extends ReportRecord {
  /** The storage key the record was written under. */
  readonly key: string
}

/** The `dsh-data-quality` storage-domain declaration. */
export const dataQualityDomainSpec = defineDomain({
  name: 'data_quality',
  version: 1,
  tables: {
    reports: domainTable<string, ReportRecord>(reportRecordSchema),
  },
})

/** Handle over the reports table with deterministic key construction. */
export interface ReportStore {
  /**
   * Persist one run report.
   * @param record - the report envelope (kind/dataset/at/report).
   * @returns the storage key the record was written under.
   */
  put(record: ReportRecord): Promise<string>
  /**
   * Read one persisted report.
   * @param key - the key {@link put} returned.
   * @returns the record, or `undefined` when absent.
   */
  get(key: string): ReportRecord | undefined
  /**
   * Snapshot of every record of one kind, ordered by key (chronological).
   * @param kind - the report kind.
   * @returns the stored reports (empty when none match).
   */
  list(kind: ReportRecord['kind']): StoredReport[]
  /**
   * Delete one persisted report.
   * @param key - the report key.
   * @returns whether a record was removed.
   */
  delete(key: string): Promise<boolean>
}

/** Options for querying persisted reports. */
export interface ReportListOptions {
  /** Restrict to one absolute workspace root. */
  readonly workspace?: string | undefined
  /** Restrict to one workspace-relative dataset path. */
  readonly dataset?: string | undefined
  /** Inclusive lower bound on the run timestamp (epoch ms). */
  readonly since?: number | undefined
  /** Return order; defaults to chronological ascending. */
  readonly order?: 'asc' | 'desc' | undefined
  /** Maximum records to return after filtering/ordering. */
  readonly limit?: number | undefined
  /** Records to skip after filtering/ordering. */
  readonly offset?: number | undefined
}

/** Well-formed report-key shape: `<17-digit timestamp>-<kind>-<8-hex fingerprint>`. */
const REPORT_KEY_PATTERN = /^\d{17}-(?:profile|clean|verify|citations|clean-diff)-[0-9a-f]{8}$/u

/**
 * Whether `key` is a well-formed, path-safe storage report key. Rejects any
 * key with separators, traversal, or unexpected characters before it can be
 * handed to the storage backend.
 * @param key - candidate report key.
 * @returns whether the key matches the deterministic report-key format.
 */
export function isValidReportKey(key: string): boolean {
  return REPORT_KEY_PATTERN.test(key)
}

/** Pad to two digits for the key timestamp. */
function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Build the storage key for one run: `YYYYMMDDHHmmssSSS-<kind>-<pathFp>`.
 * UTC digits keep the key timezone-independent and filename-safe everywhere.
 * @param record - the report envelope.
 * @returns the deterministic key.
 */
export function reportKeyOf(record: ReportRecord): string {
  const date = new Date(record.at)
  const stamp =
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}${String(date.getUTCMilliseconds()).padStart(3, '0')}`
  const identity = record.workspace === undefined &&
    record.sourceSha256 === undefined &&
    record.sequence === undefined
    ? record.dataset
    : [record.workspace ?? '', record.dataset, record.sourceSha256 ?? '', record.sequence ?? ''].join('\0')
  return `${stamp}-${record.kind}-${pathFingerprint(identity)}`
}
