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
import type { Context } from '@deepseek-ai/cordis';
import { Config } from './config.js';
export declare const name = "data-quality";
/** The four model tools and the durable report domain. */
export declare const inject: string[];
export { Config, resolveConfig } from './config.js';
export type { Config as DataQualityConfig, ResolvedConfig, ScorecardWeights } from './config.js';
export { VERSION } from './version.js';
export { DataQualityService, type CitationCheckOptions, type CitationCheckPersisted, type CitationCheckRequest, type CitationCheckResult, type DataReportValue, type ExportReportHtmlRequest, type ExportReportHtmlResult, type ProfileRequest, type CleanRequest, type CleanRunReport, type ReportComparison, type ReportView, type VerifyRequest, } from './service.js';
export { LocalDataQualityService, type ProviderDeps } from './provider-local.js';
export type { CleanRule, CleanRuleLog, CleanResult } from './clean.js';
export { computeCleanContract, computeCleanProfileDiff, type CleanContractSummary, type CleanProfileDiff } from './contract.js';
export type { ProfileReport, ColumnProfile, NumericProfile, DateProfile, StringProfile, DuplicateDetection, InferredType } from './profile.js';
export type { VerifyRule, VerifyReport, VerifyRuleResult, VerifyEvidenceRow, VerifyExpectation, VerifyExpectationResult, VerifyMetric } from './verify.js';
export { parseLocator, checkCitations, verifyExpectations, VerifyExpectationError } from './verify.js';
export { profileTable, renderProfileText, detectDuplicateRows, countDuplicateRows, numericProfile } from './profile.js';
export { computeScorecard, type DataQualityScorecard, type ScorecardDimension, type ScorecardDimensionName } from './scorecard.js';
export { INDUSTRY_PRESETS, INDUSTRY_PRESET_IDS, resolveIndustryPreset, type IndustryPreset } from './presets.js';
export { applyCleanRules, serializeDelimited } from './clean.js';
export { verifyTable, renderVerifyText } from './verify.js';
export { DatasetError, loadTable, loadDocument, readDatasetFile, detectEncoding, parseDelimited, parseJsonTable, resolveWorkspacePath, resolveWorkspacePathReal, sampleRows, isMissing, parseNumeric, parseDate, parseDateCell, dateFormatOf, parseBoolean, type Table, type Row, type Cell, type DocumentRoot, type DateParse, type DateFormat, type EncodingInfo, type SourceEncoding, } from './dataset.js';
export { dataQualityDomainSpec, reportKeyOf, reportRecordSchema, isValidReportKey, type ReportRecord, type ReportStore, type StoredReport } from './store.js';
export { DATA_QUALITY_EVENT_TYPES, appendDataQualityEvent, type DataQualityEventData, type DataQualityEventType } from './events.js';
export { MAX_CELL_TEXT, truncateCell, truncateRow } from './present.js';
export { renderProfileHtml, renderCleanHtml, renderVerifyHtml, renderCitationsHtml, type CleanReportHtml } from './report-html.js';
export { REPORT_SCHEMA_VERSION } from './version.js';
export { DataQualityError, type DataQualityErrorCode } from './errors.js';
export { DATASET_EXTENSIONS, DEFAULT_ALLOWED_EXTENSIONS, isKnownDatasetExtension, matchDatasetExtension, type DatasetExtension, type DatasetFormat, } from './formats.js';
export { SchemaError, evaluateSchema, parseTableSchema, schemaSha256, type ColumnSchema, type SchemaCheckResult, type SchemaColumnType, type SchemaEvaluation, type SchemaEvidenceRow, type TableSchema, } from './schema.js';
export { compareProfiles, type ProfileComparison } from './compare.js';
export { MAX_REGEX_PATTERN_LENGTH, compileUserRegex } from './regex.js';
export { loadOfficeTable, officeKitOf, type OfficeTableOptions } from './office.js';
export { datasetSourceOf, readFileBytesCapped, resolveWorkspaceFilePath, resolveWorkspaceFilePathReal, type DatasetSourceInfo } from './dataset.js';
export { REPORT_KINDS, type ReportKind, type ReportListOptions } from './store.js';
/**
 * Mount the seam: resolve config (fail loud), open the report domain, publish
 * `ctx.dataQuality`, and register the four tools. Optional command/skill
 * surfaces mount only when their services exist. With `enabled: false` the
 * plugin registers nothing and stays inert.
 * @param ctx - the plugin context (host).
 * @param config - raw plugin config.
 */
export declare function apply(ctx: Context, config?: Config): Promise<void>;
//# sourceMappingURL=index.d.ts.map