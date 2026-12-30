/**
 * `dsh-data-quality` — deterministic data profiling, cleaning, and
 * verification for DeepSeek Harness. Mounts the `ctx.dataQuality` capability
 * seam (Service Definition in `service.ts`, local Provider in
 * `provider-local.ts`), registers the `data_profile` / `data_clean` /
 * `data_verify` / `data_report` model tools (Consumers — all computation goes
 * through the service layer), persists workspace-aware run reports to the
 * `data_quality` storage domain, optionally registers the data-quality
 * workflow skill and `/data-quality` command, and appends adaptive
 * `data-quality/*` session events on hosts that can carry them.
 *
 * Function plugin — no default export (the Loader unwraps
 * `exports.default ?? exports`, and a stray default would discard
 * `name`/`inject`/`Config`/`apply`).
 * @module dsh-data-quality
 */

import type { Context } from '@deepseek-ai/cordis'
// Type-only: registers the `ctx.storageDomain` Context merge for the inject.
import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import { Config, resolveConfig } from './config.ts'
import { dataQualityDomainSpec, reportKeyOf, type ReportStore } from './store.ts'
import { LocalDataQualityService } from './provider-local.ts'
import { defineProfileTool } from './tools/profile.ts'
import { defineCleanTool } from './tools/clean.ts'
import { defineVerifyTool } from './tools/verify.ts'
import { defineReportTool } from './tools/report.ts'
import { VERSION } from './version.ts'
import { registerDataQualityCommand } from './commands.ts'
import { registerDataQualitySkill } from './skills.ts'

export const name = 'data-quality'
/** The four model tools and the durable report domain. */
export const inject = ['tools', 'storageDomain']

export { Config, resolveConfig } from './config.ts'
export type { Config as DataQualityConfig, ResolvedConfig, ScorecardWeights } from './config.ts'
export { VERSION } from './version.ts'
export {
  DataQualityService,
  type CitationCheckOptions,
  type CitationCheckPersisted,
  type CitationCheckRequest,
  type CitationCheckResult,
  type DataReportValue,
  type ExportReportHtmlRequest,
  type ExportReportHtmlResult,
  type ProfileRequest,
  type CleanRequest,
  type CleanRunReport,
  type ReportComparison,
  type ReportView,
  type VerifyRequest,
} from './service.ts'
export { LocalDataQualityService, type ProviderDeps } from './provider-local.ts'
export type { CleanRule, CleanRuleLog, CleanResult } from './clean.ts'
export { computeCleanContract, computeCleanProfileDiff, type CleanContractSummary, type CleanProfileDiff } from './contract.ts'
export type { ProfileReport, ColumnProfile, NumericProfile, DateProfile, StringProfile, DuplicateDetection, InferredType } from './profile.ts'
export type { VerifyRule, VerifyReport, VerifyRuleResult, VerifyEvidenceRow, VerifyExpectation, VerifyExpectationResult, VerifyMetric } from './verify.ts'
export { parseLocator, checkCitations, verifyExpectations, VerifyExpectationError } from './verify.ts'
export { profileTable, renderProfileText, detectDuplicateRows, countDuplicateRows, numericProfile } from './profile.ts'
export { computeScorecard, type DataQualityScorecard, type ScorecardDimension, type ScorecardDimensionName } from './scorecard.ts'
export { INDUSTRY_PRESETS, INDUSTRY_PRESET_IDS, resolveIndustryPreset, type IndustryPreset } from './presets.ts'
export { applyCleanRules, serializeDelimited } from './clean.ts'
export { verifyTable, renderVerifyText } from './verify.ts'
export {
  DatasetError,
  loadTable,
  loadDocument,
  readDatasetFile,
  detectEncoding,
  parseDelimited,
  parseJsonTable,
  resolveWorkspacePath,
  resolveWorkspacePathReal,
  sampleRows,
  isMissing,
  parseNumeric,
  parseDate,
  parseDateCell,
  dateFormatOf,
  parseBoolean,
  type Table,
  type Row,
  type Cell,
  type DocumentRoot,
  type DateParse,
  type DateFormat,
  type EncodingInfo,
  type SourceEncoding,
} from './dataset.ts'
export { dataQualityDomainSpec, reportKeyOf, reportRecordSchema, isValidReportKey, type ReportRecord, type ReportStore, type StoredReport } from './store.ts'
export { DATA_QUALITY_EVENT_TYPES, appendDataQualityEvent, type DataQualityEventData, type DataQualityEventType } from './events.ts'
export { MAX_CELL_TEXT, truncateCell, truncateRow } from './present.ts'
export { renderProfileHtml, renderCleanHtml, renderVerifyHtml, renderCitationsHtml, type CleanReportHtml } from './report-html.ts'
export { REPORT_SCHEMA_VERSION } from './version.ts'
export { DataQualityError, type DataQualityErrorCode } from './errors.ts'
export {
  DATASET_EXTENSIONS,
  DEFAULT_ALLOWED_EXTENSIONS,
  isKnownDatasetExtension,
  matchDatasetExtension,
  type DatasetExtension,
  type DatasetFormat,
} from './formats.ts'
export {
  SchemaError,
  evaluateSchema,
  parseTableSchema,
  schemaSha256,
  type ColumnSchema,
  type SchemaCheckResult,
  type SchemaColumnType,
  type SchemaEvaluation,
  type SchemaEvidenceRow,
  type TableSchema,
} from './schema.ts'
export { compareProfiles, type ProfileComparison } from './compare.ts'
export { MAX_REGEX_PATTERN_LENGTH, compileUserRegex } from './regex.ts'
export { loadOfficeTable, officeKitOf, type OfficeTableOptions } from './office.ts'
export { datasetSourceOf, readFileBytesCapped, resolveWorkspaceFilePath, resolveWorkspaceFilePathReal, type DatasetSourceInfo } from './dataset.ts'
export { REPORT_KINDS, type ReportKind, type ReportListOptions } from './store.ts'

/**
 * Mount the seam: resolve config (fail loud), open the report domain, publish
 * `ctx.dataQuality`, and register the four tools. Optional command/skill
 * surfaces mount only when their services exist. With `enabled: false` the
 * plugin registers nothing and stays inert.
 * @param ctx - the plugin context (host).
 * @param config - raw plugin config.
 */
export async function apply(ctx: Context, config: Config = {}): Promise<void> {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const resolved = resolveConfig(config)
  const logger = ctx.logger('data-quality')
  if (!resolved.enabled) {
    logger.info('disabled: enabled is false — no service or tools are mounted')
    return
  }

  let store: ReportStore | undefined
  let domain: Domain<typeof dataQualityDomainSpec> | undefined
  if (resolved.storeReports) {
    domain = await ctx.storageDomain.open(dataQualityDomainSpec)
    // Disposal during the open await: the fiber is gone, so nothing may be
    // registered any more — release the freshly opened handle instead of
    // leaking it (the storage facility is single-open per name, so an
    // unreleased handle also blocks a later remount).
    if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) {
      await domain.close()
      return
    }
    const reports = domain.table('reports')
    store = {
      put: async (record) => {
        const key = reportKeyOf(record)
        await reports.put(key, record)
        return key
      },
      get: (key) => reports.get(key),
      list: (kind) =>
        [...reports.entries()]
          .filter(([, record]) => record.kind === kind)
          .sort(([keyA], [keyB]) => (keyA < keyB ? -1 : keyA > keyB ? 1 : 0))
          .map(([key, record]) => ({ key, ...record })),
      delete: (key) => reports.delete(key),
    }
  }

  // Service Provider: constructs the local DataQualityService (which publishes ctx.dataQuality) and registers the four model tools below through ctx.tools.register. The registrations live in one effect whose disposer unregisters them in reverse order, so an unmount during apply can neither lose a registration nor leave one behind.
  const service = new LocalDataQualityService(ctx, resolved, { store, now: Date.now })
  ctx.effect(() => {
    const disposers = [
      ctx.tools.register(defineProfileTool(service, ctx)),
      ctx.tools.register(defineCleanTool(service, ctx)),
      ctx.tools.register(defineVerifyTool(service, ctx)),
      ctx.tools.register(defineReportTool(service, ctx)),
    ]
    return () => {
      for (const dispose of disposers.reverse()) dispose()
    }
  }, 'dsh-data-quality: tools')
  ctx.inject(['skills'], (child) => {
    const childFiber = (child as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (fiber?.isDisposed || fiber?.signal?.aborted || childFiber?.isDisposed || childFiber?.signal?.aborted) return
    registerDataQualitySkill(child)
  })
  ctx.inject(['commands'], (child) => {
    const childFiber = (child as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (fiber?.isDisposed || fiber?.signal?.aborted || childFiber?.isDisposed || childFiber?.signal?.aborted) return
    registerDataQualityCommand(child, service)
  })
  logger.info(`dsh-data-quality ${VERSION} mounted: ctx.dataQuality + data_profile/data_clean/data_verify/data_report`)

  if (domain !== undefined) {
    const handle = domain
    ctx.effect(() => async () => {
      await handle.close()
    }, 'dsh-data-quality: storage domain')
  }
}
