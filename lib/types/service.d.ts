/**
 * Service Definition of the `dsh-data-quality` capability seam: the
 * `ctx.dataQuality` surface other plugins may optionally consume, plus the
 * internal request/report types the local Provider and the tool Consumers
 * share. The {@link CitationCheckRequest} / {@link CitationCheckResult}
 * citation contract is FROZEN for cross-plugin consumers — change it only
 * with a coordinated ecosystem migration.
 * @module dsh-data-quality/service
 */
import { Service, type Context } from '@deepseek-ai/cordis';
import type { Session } from '@deepseek-ai/dsh-session';
import type { JsonValue } from '@deepseek-ai/dsh-util-values';
import type { CleanRule, CleanRuleLog } from './clean.js';
import type { CleanContractSummary, CleanProfileDiff } from './contract.js';
import type { ProfileComparison } from './compare.js';
import type { ProfileReport } from './profile.js';
import type { VerifyExpectation, VerifyReport, VerifyRule } from './verify.js';
import type { DatasetSourceInfo } from './dataset.js';
import type { TableSchema } from './schema.js';
import type { ReportKind, ReportListOptions, StoredReport } from './store.js';
export interface CitationCheckRequest {
    /** Workspace-relative path of the source dataset snapshot (CSV/JSON). */
    dataset: string;
    /** Citations to verify against the dataset. */
    citations: Array<{
        /** Stable id chosen by the caller, echoed back in results. */
        id: string;
        /** JSON-path-ish locator, e.g. "rows[3].nav" or "summary.annualReturn". */
        path: string;
        /** The value as cited in the document. */
        value: number | string;
        /** Optional relative tolerance for numeric comparison, e.g. 0.01 = 1%. */
        tolerance?: number;
    }>;
}
export interface CitationCheckResult {
    results: Array<{
        id: string;
        status: 'verified' | 'mismatch' | 'not-found' | 'unverifiable';
        /** Actual value found at path, when found. */
        actual?: number | string;
        /** Human-readable evidence note. */
        note?: string;
    }>;
}
/** Optional dataset-selection context for citation checks. */
export interface CitationCheckOptions {
    /** Exact worksheet name when the dataset is an Office workbook. */
    readonly sheet?: string | undefined;
}
/** Profile request through the service layer (tools pass the session workspace). */
export interface ProfileRequest {
    /** Workspace-relative dataset path. */
    readonly dataset: string;
    /** Optional deterministic systematic sample size for column cards. */
    readonly sample?: number | undefined;
    /** Optional industry preset id; its expected columns feed the scorecard's declared schema. */
    readonly industryPreset?: string | undefined;
    /** Optional custom table schema (mutually exclusive with industryPreset/schemaPath). */
    readonly schema?: TableSchema | undefined;
    /** Optional workspace-relative path to a JSON schema file. */
    readonly schemaPath?: string | undefined;
    /** Worksheet name when the dataset is an Office workbook. */
    readonly sheet?: string | undefined;
    /** Absolute workspace root the dataset resolves inside. */
    readonly workspace: string;
    /** Calling session (receives the `data-quality/profile` event), when any. */
    readonly session?: Session | undefined;
    /** Cancellation from the tool call. */
    readonly signal?: AbortSignal | undefined;
}
/** Clean request through the service layer. */
export interface CleanRequest {
    /** Workspace-relative dataset path. */
    readonly dataset: string;
    /** Non-empty declarative cleaning rule list, applied in order. */
    readonly rules: readonly CleanRule[];
    /** Workspace-relative output path; omitted = no disk write, preview only. */
    readonly outputPath?: string | undefined;
    /** Output overwrite policy for an existing `outputPath`; defaults to overwrite. */
    readonly ifExists?: 'overwrite' | 'fail' | undefined;
    /** Worksheet name when the dataset is an Office workbook. */
    readonly sheet?: string | undefined;
    /** Dry run: no file written, no report persisted; returns the plan + expected contract/diff preview. */
    readonly dryRun?: boolean | undefined;
    /** Absolute workspace root the dataset resolves inside. */
    readonly workspace: string;
    /** Calling session (receives the `data-quality/clean` event), when any. */
    readonly session?: Session | undefined;
    /** Opaque tool-execution actor for fs observation attribution. */
    readonly actor?: object | undefined;
    /** Cancellation from the tool call. */
    readonly signal?: AbortSignal | undefined;
}
/** Verify request through the service layer. */
export interface VerifyRequest {
    /** Workspace-relative dataset path. */
    readonly dataset: string;
    /** Declarative verification rules; may be empty when a schema is supplied. */
    readonly rules: readonly VerifyRule[];
    /** Optional custom table schema. */
    readonly schema?: TableSchema | undefined;
    /** Optional workspace-relative path to a JSON schema file. */
    readonly schemaPath?: string | undefined;
    /** Worksheet name when the dataset is an Office workbook. */
    readonly sheet?: string | undefined;
    /** Optional metric expectations to reconcile. */
    readonly expectations?: readonly VerifyExpectation[] | undefined;
    /** Absolute workspace root the dataset resolves inside. */
    readonly workspace: string;
    /** Calling session (receives the `data-quality/verify` event), when any. */
    readonly session?: Session | undefined;
    /** Cancellation from the tool call. */
    readonly signal?: AbortSignal | undefined;
}
/** The value a clean run returns (tool canonical value minus presentation). */
export interface CleanRunReport {
    /** The persisted-report schema version. */
    readonly schemaVersion: number;
    readonly dataset: string;
    /** Absolute workspace root the dataset was resolved inside, when known. */
    readonly workspace?: string;
    readonly inputRows: number;
    readonly outputRows: number;
    /** Whether this was a dry run (no file written, no report persisted). */
    readonly dryRun: boolean;
    readonly logs: CleanRuleLog[];
    /** Pre-delivery contract validation summary (dedupe/uniqueness/non-null/type/decision regressions). */
    readonly contract: CleanContractSummary;
    /** First `evidenceRowLimit` cleaned rows for inspection (display-truncated). */
    readonly preview: {
        readonly columns: string[];
        readonly rows: Array<Record<string, JsonValue>>;
    };
    /** Expected before/after profile diff preview; present only for dry runs. */
    readonly diffPreview?: CleanProfileDiff;
    /** Workspace-relative output path when the run wrote a file. */
    readonly outputPath?: string;
    /** Whether an existing output file was replaced. */
    readonly replaced?: boolean;
    /** Source identity of the input dataset. */
    readonly source?: DatasetSourceInfo;
    /** Content identity of the written output, when a file was written. */
    readonly outputSource?: DatasetSourceInfo;
    /** Storage-domain key of the persisted report, when persistence is on. */
    readonly reportKey?: string;
    readonly generatedAt: number;
}
/** The value a verifyCitation call persists (report envelope kind `citations`). */
export interface CitationCheckPersisted {
    /** The persisted-report schema version. */
    readonly schemaVersion: number;
    readonly dataset: string;
    /** Absolute workspace root used to resolve the dataset, when known. */
    readonly workspace?: string;
    readonly checked: number;
    readonly verified: number;
    readonly mismatched: number;
    readonly notFound: number;
    readonly unverifiable: number;
    readonly results: CitationCheckResult['results'];
    /** Source identity of the dataset read for this check. */
    readonly source?: DatasetSourceInfo;
    readonly generatedAt: number;
}
/** One report record projected into the model-facing canonical value. */
export interface ReportView {
    readonly key: string;
    readonly kind: ReportKind;
    readonly at: number;
    readonly dataset: string;
    readonly workspace?: string;
    readonly report?: JsonValue;
}
/** The canonical value returned by `data_report`. */
export interface DataReportValue {
    readonly key?: string;
    readonly kind?: ReportKind;
    readonly reportKind?: ReportKind;
    readonly format?: 'json' | 'html';
    readonly records: ReportView[];
    /** Self-contained offline HTML (present only when `format: html` and no outputPath). */
    readonly html?: string;
    /** Workspace-relative HTML file path when `outputPath` was requested. */
    readonly htmlPath?: string;
    /** Byte length of the written HTML file. */
    readonly htmlBytes?: number;
}
/** Request to write one persisted report as an offline HTML file. */
export interface ExportReportHtmlRequest {
    /** Absolute workspace root for confinement. */
    readonly workspace: string;
    /** Workspace-relative output path (normally `.html`). */
    readonly outputPath: string;
    /** Calling session, for sandbox policy and output ownership. */
    readonly session?: Session | undefined;
    /** Opaque tool-execution actor for fs observation attribution. */
    readonly actor?: object | undefined;
    /** Caller cancellation. */
    readonly signal?: AbortSignal | undefined;
}
/** One exported HTML report. */
export interface ExportReportHtmlResult {
    readonly reportKey: string;
    readonly path: string;
    readonly bytes: number;
    readonly replaced: boolean;
}
/** Two profile reports with their storage keys. */
export interface ReportComparison extends ProfileComparison {
    readonly beforeReportKey: string;
    readonly afterReportKey: string;
}
/**
 * The `ctx.dataQuality` service. The local Provider implements deterministic
 * TypeScript computation; Consumers (the three tools and third-party plugins)
 * never re-implement the math.
 */
export declare abstract class DataQualityService extends Service {
    /**
     * Register as `dataQuality` on the context.
     * @param ctx - the plugin context.
     */
    constructor(ctx: Context);
    /**
     * Frozen cross-plugin contract: verify document citations against a dataset
     * snapshot. The dataset resolves against the configured service workspace
     * root (`workspaceRoot`, defaulting to the harness launch directory).
     * @param request - dataset path plus citations.
     * @returns one result per citation, ids echoed.
     */
    abstract verifyCitations(request: CitationCheckRequest): Promise<CitationCheckResult>;
    /**
     * Workspace-aware citation check. The dataset resolves inside `workspace`
     * instead of the service-level configured root; the original frozen
     * `verifyCitations` method remains unchanged for existing consumers.
     * @param workspace - absolute workspace root.
     * @param request - dataset path plus citations.
     * @param options - optional Office sheet selection.
     * @returns one result per citation, ids echoed.
     */
    abstract verifyCitationsIn(workspace: string, request: CitationCheckRequest, options?: CitationCheckOptions): Promise<CitationCheckResult>;
    /**
     * Profile a workspace dataset (row/column counts, inferred types,
     * missingness, cardinality, numeric distribution, suspected anomalies).
     * @param request - dataset path, optional sample size, workspace root.
     * @returns the profile report.
     */
    abstract profileDataset(request: ProfileRequest): Promise<ProfileReport>;
    /**
     * Apply declarative cleaning rules to a workspace dataset. The source file
     * is never overwritten; without `outputPath` nothing touches the disk.
     * @param request - dataset path, ordered rules, optional output path, workspace root.
     * @returns the cleaned preview plus the per-rule audit log.
     */
    abstract cleanDataset(request: CleanRequest): Promise<CleanRunReport>;
    /**
     * Apply declarative verification rules to a workspace dataset. A failing
     * dataset is a normal result (`passed: false`), never a thrown error.
     * @param request - dataset path, rules, workspace root.
     * @returns the verify report.
     */
    abstract verifyDataset(request: VerifyRequest): Promise<VerifyReport>;
    /**
     * Read one persisted report by its storage key. The key is validated
     * against the deterministic report-key format (path-safe) and a missing
     * record fails loud.
     * @param key - the storage report key.
     * @returns the stored report (with its key).
     */
    abstract getReport(key: string): Promise<StoredReport>;
    /**
     * List persisted reports of one kind, optionally filtered and paginated.
     * @param kind - the report kind.
     * @param options - workspace/dataset/time filters and ordering.
     * @returns the matching reports (empty when none match).
     */
    abstract listReports(kind: ReportKind, options?: ReportListOptions): Promise<StoredReport[]>;
    /**
     * Render one persisted report as a self-contained offline HTML document.
     * @param key - the report key.
     * @returns the report key, kind, and HTML text.
     */
    abstract renderReportHtml(key: string): Promise<{
        readonly reportKey: string;
        readonly kind: ReportKind;
        readonly html: string;
    }>;
    /**
     * Render and write one report as an offline HTML file inside a workspace.
     * @param key - the report key.
     * @param request - workspace, output path, session/actor, and cancellation.
     * @returns the written path, byte count, and whether an existing file was replaced.
     */
    abstract exportReportHtml(key: string, request: ExportReportHtmlRequest): Promise<ExportReportHtmlResult>;
    /**
     * Compare two persisted profile reports (row/column drift, schema drift,
     * duplicate-rate drift, scorecard deltas).
     * @param beforeKey - earlier report key.
     * @param afterKey - later report key.
     * @returns the comparison.
     */
    abstract compareReports(beforeKey: string, afterKey: string): Promise<ReportComparison>;
}
declare module '@deepseek-ai/cordis' {
    interface Context {
        /** Deterministic data profiling / cleaning / verification, when the dsh-data-quality bundle is mounted. */
        dataQuality: DataQualityService;
    }
}
/** Re-exports so consumers pull the whole seam vocabulary from one module. */
export type { CleanResult, CleanRule, CleanRuleLog } from './clean.js';
export type { CleanContractSummary, CleanProfileDiff } from './contract.js';
export type { ProfileReport } from './profile.js';
export type { VerifyReport, VerifyRule, VerifyExpectation, VerifyExpectationResult, VerifyMetric } from './verify.js';
export type { ReportKind, ReportListOptions, ReportRecord, REPORT_KINDS, StoredReport } from './store.js';
//# sourceMappingURL=service.d.ts.map