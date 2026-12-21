/**
 * Config schema and resolution for `dsh-data-quality`. Every tunable is a
 * validated {@link Config} field changeable from cordis.yml; the resolution
 * step validates bounds so misconfiguration fails loud at mount.
 * @module dsh-data-quality/config
 */
import z from '@deepseek-ai/schemastery';
/** Per-dimension scorecard weights (all optional; defaults fill to `1` = equal). */
export interface ScorecardWeights {
    completeness?: number;
    uniqueness?: number;
    validity?: number;
    consistency?: number;
    timeliness?: number;
    accuracy?: number;
}
/** Raw plugin config — every field optional; {@link resolveConfig} supplies the defaults. */
export interface Config {
    /** Master switch; `false` mounts nothing. */
    enabled?: boolean;
    /** Hard row cap per dataset load. */
    maxRows?: number;
    /** Hard file-size cap in MiB per dataset load. */
    maxFileSizeMB?: number;
    /** Default relative tolerance for numeric citation comparison. */
    defaultTolerance?: number;
    /** Cap on evidence rows (verify) and preview rows (clean) in one result. */
    evidenceRowLimit?: number;
    /** Extensions accepted as datasets (dot-prefixed, lowercase). */
    allowedExtensions?: string[];
    /** Absolute root for service-level calls without a session workspace; empty = process launch directory. */
    workspaceRoot?: string;
    /** Persist reports to the `data_quality` storage domain. */
    storeReports?: boolean;
    /** Per-dimension weights for the scorecard's weighted overall total (non-negative). */
    scorecardWeights?: ScorecardWeights;
    /** Maximum persisted reports kept per kind; `0` keeps every report. */
    maxReportsPerKind?: number;
    /**
     * Date cells older than this many days (relative to the run clock) count as
     * untimely in the scorecard; `0` disables stale-date scoring (future dates
     * are still untimely).
     */
    timelinessMaxAgeDays?: number;
}
/** Fully resolved config handed to the runtime. */
export interface ResolvedConfig {
    readonly enabled: boolean;
    readonly maxRows: number;
    readonly maxFileSizeMB: number;
    readonly defaultTolerance: number;
    readonly evidenceRowLimit: number;
    readonly allowedExtensions: readonly string[];
    readonly workspaceRoot: string;
    readonly storeReports: boolean;
    readonly scorecardWeights: Required<ScorecardWeights>;
    readonly maxReportsPerKind: number;
    readonly timelinessMaxAgeDays: number;
}
/** Schemastery schema: the loader validates and fills defaults before `apply`. */
export declare const Config: z<Config>;
/**
 * Validate raw values and fill explicit defaults. Invalid bounds throw here —
 * misconfiguration fails loud at mount even without the Schemastery loader.
 * @param config - raw (possibly partial) plugin config.
 * @returns the fully resolved config.
 */
export declare function resolveConfig(config?: Config): ResolvedConfig;
//# sourceMappingURL=config.d.ts.map