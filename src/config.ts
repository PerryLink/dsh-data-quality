/**
 * Config schema and resolution for `dsh-data-quality`. Every tunable is a
 * validated {@link Config} field changeable from cordis.yml; the resolution
 * step validates bounds so misconfiguration fails loud at mount.
 * @module dsh-data-quality/config
 */

import z from '@deepseek-ai/schemastery'
import { DATASET_EXTENSIONS, DEFAULT_ALLOWED_EXTENSIONS, isKnownDatasetExtension } from './formats.ts'

/** Per-dimension scorecard weights (all optional; defaults fill to `1` = equal). */
export interface ScorecardWeights {
  completeness?: number
  uniqueness?: number
  validity?: number
  consistency?: number
  timeliness?: number
  accuracy?: number
}

/** The six scorecard dimension ids, in report order (kept in sync with `scorecard.ts`). */
const SCORECARD_DIMENSIONS = ['completeness', 'uniqueness', 'validity', 'consistency', 'timeliness', 'accuracy'] as const

/** Equal-weight defaults for {@link ScorecardWeights}. */
const EQUAL_WEIGHTS: Required<ScorecardWeights> = {
  completeness: 1,
  uniqueness: 1,
  validity: 1,
  consistency: 1,
  timeliness: 1,
  accuracy: 1,
}

/** Raw plugin config — every field optional; {@link resolveConfig} supplies the defaults. */
export interface Config {
  /** Master switch; `false` mounts nothing. */
  enabled?: boolean
  /** Hard row cap per dataset load. */
  maxRows?: number
  /** Hard file-size cap in MiB per dataset load. */
  maxFileSizeMB?: number
  /** Default relative tolerance for numeric citation comparison. */
  defaultTolerance?: number
  /** Cap on evidence rows (verify) and preview rows (clean) in one result. */
  evidenceRowLimit?: number
  /** Extensions accepted as datasets (dot-prefixed, lowercase). */
  allowedExtensions?: string[]
  /** Absolute root for service-level calls without a session workspace; empty = process launch directory. */
  workspaceRoot?: string
  /** Persist reports to the `data_quality` storage domain. */
  storeReports?: boolean
  /** Per-dimension weights for the scorecard's weighted overall total (non-negative). */
  scorecardWeights?: ScorecardWeights
  /** Maximum persisted reports kept per kind; `0` keeps every report. */
  maxReportsPerKind?: number
  /**
   * Date cells older than this many days (relative to the run clock) count as
   * untimely in the scorecard; `0` disables stale-date scoring (future dates
   * are still untimely).
   */
  timelinessMaxAgeDays?: number
}

/** Fully resolved config handed to the runtime. */
export interface ResolvedConfig {
  readonly enabled: boolean
  readonly maxRows: number
  readonly maxFileSizeMB: number
  readonly defaultTolerance: number
  readonly evidenceRowLimit: number
  readonly allowedExtensions: readonly string[]
  readonly workspaceRoot: string
  readonly storeReports: boolean
  readonly scorecardWeights: Required<ScorecardWeights>
  readonly maxReportsPerKind: number
  readonly timelinessMaxAgeDays: number
}

/** Schemastery schema: the loader validates and fills defaults before `apply`. */
export const Config: z<Config> = z.object({
  enabled: z.boolean().default(true),
  maxRows: z.number().default(200_000),
  maxFileSizeMB: z.number().default(64),
  defaultTolerance: z.number().default(1e-9),
  evidenceRowLimit: z.number().default(20),
  allowedExtensions: z.array(z.string()).default([...DEFAULT_ALLOWED_EXTENSIONS]),
  workspaceRoot: z.string().default(''),
  storeReports: z.boolean().default(true),
  scorecardWeights: z
    .object({
      completeness: z.number().default(1),
      uniqueness: z.number().default(1),
      validity: z.number().default(1),
      consistency: z.number().default(1),
      timeliness: z.number().default(1),
      accuracy: z.number().default(1),
    })
    .default(EQUAL_WEIGHTS),
  maxReportsPerKind: z.number().default(0),
  timelinessMaxAgeDays: z.number().default(0),
})

/** Throw unless `value` is a positive safe integer. */
function assertPositiveInt(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive safe integer, got ${String(value)}`)
  }
}

/** Throw unless `value` is a finite number in `[min, max]`. */
function assertFiniteRange(name: string, value: number, min: number, max: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new TypeError(`${name} must be a finite number in [${min}, ${max}], got ${String(value)}`)
  }
}

/**
 * Validate raw values and fill explicit defaults. Invalid bounds throw here —
 * misconfiguration fails loud at mount even without the Schemastery loader.
 * @param config - raw (possibly partial) plugin config.
 * @returns the fully resolved config.
 */
export function resolveConfig(config: Config = {}): ResolvedConfig {
  const maxRows = config.maxRows ?? 200_000
  assertPositiveInt('maxRows', maxRows)
  const maxFileSizeMB = config.maxFileSizeMB ?? 64
  assertFiniteRange('maxFileSizeMB', maxFileSizeMB, Number.MIN_VALUE, 1024)
  const defaultTolerance = config.defaultTolerance ?? 1e-9
  assertFiniteRange('defaultTolerance', defaultTolerance, 0, 1)
  const evidenceRowLimit = config.evidenceRowLimit ?? 20
  assertPositiveInt('evidenceRowLimit', evidenceRowLimit)

  const allowedExtensions = (config.allowedExtensions ?? [...DEFAULT_ALLOWED_EXTENSIONS]).map((ext) => {
    if (!/^(?:\.[a-z0-9]+)+$/u.test(ext)) {
      throw new TypeError(`allowedExtensions entries must be dot-prefixed lowercase extensions, got ${JSON.stringify(ext)}`)
    }
    if (!isKnownDatasetExtension(ext)) {
      throw new TypeError(
        `allowedExtensions entry ${JSON.stringify(ext)} is not a supported dataset extension; choose from ${DATASET_EXTENSIONS.map((entry) => entry.extension).join(', ')}`,
      )
    }
    return ext
  })
  if (allowedExtensions.length === 0) {
    throw new TypeError('allowedExtensions must not be empty')
  }

  const scorecardWeights = resolveScorecardWeights(config.scorecardWeights)
  const maxReportsPerKind = config.maxReportsPerKind ?? 0
  if (!Number.isSafeInteger(maxReportsPerKind) || maxReportsPerKind < 0) {
    throw new TypeError(`maxReportsPerKind must be a non-negative safe integer, got ${String(maxReportsPerKind)}`)
  }
  const timelinessMaxAgeDays = config.timelinessMaxAgeDays ?? 0
  if (!Number.isFinite(timelinessMaxAgeDays) || timelinessMaxAgeDays < 0) {
    throw new TypeError(`timelinessMaxAgeDays must be a non-negative finite number, got ${String(timelinessMaxAgeDays)}`)
  }

  return {
    enabled: config.enabled ?? true,
    maxRows,
    maxFileSizeMB,
    defaultTolerance,
    evidenceRowLimit,
    allowedExtensions,
    workspaceRoot: config.workspaceRoot ?? '',
    storeReports: config.storeReports ?? true,
    scorecardWeights,
    maxReportsPerKind,
    timelinessMaxAgeDays,
  }
}

/** Resolve scorecard weights, filling defaults and rejecting non-negative violations loudly. */
function resolveScorecardWeights(weights: ScorecardWeights = {}): Required<ScorecardWeights> {
  const out = {} as Required<ScorecardWeights>
  for (const dimension of SCORECARD_DIMENSIONS) {
    const value = weights[dimension] ?? 1
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new TypeError(`scorecardWeights.${dimension} must be a non-negative finite number, got ${String(value)}`)
    }
    out[dimension] = value
  }
  return out
}
