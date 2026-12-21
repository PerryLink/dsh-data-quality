/**
 * Durable report storage over the harness storage domain. The `data_quality`
 * domain keeps one record per profile/clean/verify/citations run, keyed by an
 * injected timestamp plus a path fingerprint, so reports survive a restart
 * and stay queryable without touching the session log.
 * @module dsh-data-quality/store
 */
import z from 'zod';
/** The persisted report kinds in display/canonical order. */
export declare const REPORT_KINDS: readonly ["profile", "clean", "clean-diff", "verify", "citations"];
/** One persisted report kind. */
export type ReportKind = (typeof REPORT_KINDS)[number];
/** Zod schema of one persisted report record (durable-boundary validation). */
export declare const reportRecordSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        citations: "citations";
        profile: "profile";
        clean: "clean";
        "clean-diff": "clean-diff";
        verify: "verify";
    }>;
    at: z.ZodNumber;
    dataset: z.ZodString;
    report: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    workspace: z.ZodOptional<z.ZodString>;
    sourceSha256: z.ZodOptional<z.ZodString>;
    sourceBytes: z.ZodOptional<z.ZodNumber>;
    schemaSha256: z.ZodOptional<z.ZodString>;
    schemaVersion: z.ZodOptional<z.ZodNumber>;
    sequence: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
/** One persisted report record. */
export interface ReportRecord {
    readonly kind: ReportKind;
    /** Injected run timestamp (epoch ms). */
    readonly at: number;
    /** Workspace-relative dataset path as the caller gave it. */
    readonly dataset: string;
    /** The full run report (profile/clean/verify/citations shape by `kind`). */
    readonly report: Record<string, unknown>;
    /** Absolute workspace root this run was confined to, when known. */
    readonly workspace?: string | undefined;
    /** SHA-256 of the source file bytes this run read, when known. */
    readonly sourceSha256?: string | undefined;
    /** Byte length of that source file. */
    readonly sourceBytes?: number | undefined;
    /** SHA-256 of the custom schema used by this run, when any. */
    readonly schemaSha256?: string | undefined;
    /** Schema version stamped on the report payload. */
    readonly schemaVersion?: number | undefined;
    /** Monotonic per-provider report sequence used to avoid same-ms key collisions. */
    readonly sequence?: number | undefined;
}
/** A persisted report plus its storage key (the query surface's return value). */
export interface StoredReport extends ReportRecord {
    /** The storage key the record was written under. */
    readonly key: string;
}
/** The `dsh-data-quality` storage-domain declaration. */
export declare const dataQualityDomainSpec: {
    name: string;
    version: number;
    tables: {
        reports: import("@deepseek-ai/dsh-storage-domain").DomainTableSpec<string, ReportRecord>;
    };
};
/** Handle over the reports table with deterministic key construction. */
export interface ReportStore {
    /**
     * Persist one run report.
     * @param record - the report envelope (kind/dataset/at/report).
     * @returns the storage key the record was written under.
     */
    put(record: ReportRecord): Promise<string>;
    /**
     * Read one persisted report.
     * @param key - the key {@link put} returned.
     * @returns the record, or `undefined` when absent.
     */
    get(key: string): ReportRecord | undefined;
    /**
     * Snapshot of every record of one kind, ordered by key (chronological).
     * @param kind - the report kind.
     * @returns the stored reports (empty when none match).
     */
    list(kind: ReportRecord['kind']): StoredReport[];
    /**
     * Delete one persisted report.
     * @param key - the report key.
     * @returns whether a record was removed.
     */
    delete(key: string): Promise<boolean>;
}
/** Options for querying persisted reports. */
export interface ReportListOptions {
    /** Restrict to one absolute workspace root. */
    readonly workspace?: string | undefined;
    /** Restrict to one workspace-relative dataset path. */
    readonly dataset?: string | undefined;
    /** Inclusive lower bound on the run timestamp (epoch ms). */
    readonly since?: number | undefined;
    /** Return order; defaults to chronological ascending. */
    readonly order?: 'asc' | 'desc' | undefined;
    /** Maximum records to return after filtering/ordering. */
    readonly limit?: number | undefined;
    /** Records to skip after filtering/ordering. */
    readonly offset?: number | undefined;
}
/**
 * Whether `key` is a well-formed, path-safe storage report key. Rejects any
 * key with separators, traversal, or unexpected characters before it can be
 * handed to the storage backend.
 * @param key - candidate report key.
 * @returns whether the key matches the deterministic report-key format.
 */
export declare function isValidReportKey(key: string): boolean;
/**
 * Build the storage key for one run: `YYYYMMDDHHmmssSSS-<kind>-<pathFp>`.
 * UTC digits keep the key timezone-independent and filename-safe everywhere.
 * @param record - the report envelope.
 * @returns the deterministic key.
 */
export declare function reportKeyOf(record: ReportRecord): string;
//# sourceMappingURL=store.d.ts.map