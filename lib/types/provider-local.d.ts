/**
 * The local deterministic Provider of the `ctx.dataQuality` seam: orchestrates
 * dataset loading (including gzip and the optional Office bridge), the pure
 * engines, durable report persistence, workspace-aware report queries, and
 * adaptive `data-quality/*` session events. All computation is TypeScript in
 * this process — no model arithmetic.
 * @module dsh-data-quality/provider-local
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Session } from '@deepseek-ai/dsh-session';
import type { ResolvedConfig } from './config.js';
import { type ReportKind, type ReportListOptions, type ReportStore, type StoredReport } from './store.js';
import { DataQualityService, type CitationCheckOptions, type CitationCheckRequest, type CitationCheckResult, type CleanRequest, type CleanRunReport, type ExportReportHtmlRequest, type ExportReportHtmlResult, type ProfileRequest, type ReportComparison, type VerifyRequest } from './service.js';
import type { ProfileReport } from './profile.js';
import type { VerifyReport } from './verify.js';
/** Provider construction dependencies. */
export interface ProviderDeps {
    /** Report persistence; absent when `storeReports` is off. */
    readonly store?: ReportStore | undefined;
    /** Injected clock — the single time source for reports and freshness defaults. */
    readonly now: () => number;
}
/**
 * The local deterministic `dataQuality` implementation. Mounted by the plugin
 * entry; third-party plugins consume it through `ctx.dataQuality`.
 */
export declare class LocalDataQualityService extends DataQualityService {
    private readonly config;
    private readonly deps;
    private reportSequence;
    /**
     * @param ctx - the plugin context.
     * @param config - the resolved plugin config.
     * @param deps - store handle plus the injected clock.
     */
    constructor(ctx: Context, config: ResolvedConfig, deps: ProviderDeps);
    /** The absolute root for service-level calls without a session workspace. */
    serviceRoot(): string;
    /** Resolve a dataset path and load its table, going through the optional Office bridge when needed. */
    private loadTableFor;
    /** Load a citation document, including an Office conversion to a table document. */
    private loadDocumentFor;
    /** Resolve an inline schema or a workspace schema file. */
    private resolveSchema;
    /** Persist one report when persistence is on; returns the storage key. */
    private persist;
    /** Keep at most the configured number of reports of one kind. */
    private prune;
    /** Emit the adaptive session event when the call carries a session. */
    emitEvent(session: Session | undefined, kind: 'profile' | 'clean' | 'verify', dataset: string, reportKey: string | undefined, summary: {
        rows: number;
        columns?: number;
        rules?: number;
        failedRules?: number;
        passed?: boolean;
        expectations?: number;
        failedExpectations?: number;
    }): void;
    /** @inheritdoc DataQualityService.profileDataset */
    profileDataset(request: ProfileRequest): Promise<ProfileReport>;
    /** @inheritdoc DataQualityService.cleanDataset */
    cleanDataset(request: CleanRequest): Promise<CleanRunReport>;
    /** @inheritdoc DataQualityService.getReport */
    getReport(key: string): Promise<StoredReport>;
    /** @inheritdoc DataQualityService.listReports */
    listReports(kind: ReportKind, options?: ReportListOptions): Promise<StoredReport[]>;
    /** Render one persisted report record as self-contained HTML. */
    private renderReportRecord;
    /** @inheritdoc DataQualityService.renderReportHtml */
    renderReportHtml(key: string): Promise<{
        readonly reportKey: string;
        readonly kind: ReportKind;
        readonly html: string;
    }>;
    /** @inheritdoc DataQualityService.exportReportHtml */
    exportReportHtml(key: string, request: ExportReportHtmlRequest): Promise<ExportReportHtmlResult>;
    /** @inheritdoc DataQualityService.compareReports */
    compareReports(beforeKey: string, afterKey: string): Promise<ReportComparison>;
    /** @inheritdoc DataQualityService.verifyDataset */
    verifyDataset(request: VerifyRequest): Promise<VerifyReport>;
    /** @inheritdoc DataQualityService.verifyCitations */
    verifyCitations(request: CitationCheckRequest): Promise<CitationCheckResult>;
    /** @inheritdoc DataQualityService.verifyCitationsIn */
    verifyCitationsIn(workspace: string, request: CitationCheckRequest, options?: CitationCheckOptions): Promise<CitationCheckResult>;
}
//# sourceMappingURL=provider-local.d.ts.map