/**
 * Durable, replay-safe presentation projections for the Web client tool
 * cards. These objects are persisted on `tool/result.meta`; they contain only
 * lossless JSON and never perform I/O. The browser card reads them through the
 * keyed `tool.call.toolview` slot and opens recorded workspace paths.
 * @module dsh-data-quality/presentation
 */
import type { ProfileReport } from './profile.js';
import type { CleanRunReport, DataReportValue } from './service.js';
import type { VerifyReport } from './verify.js';
import type { JsonValue } from '@deepseek-ai/dsh-util-values';
/** Compact data-profile card projection. */
export interface ProfilePresentationMeta {
    readonly kind: 'data-profile';
    readonly dataset: string;
    readonly workspace?: string;
    readonly rows: number;
    readonly columns: number;
    readonly duplicateRows: number;
    readonly sampled: boolean;
    readonly overall: number | null;
    readonly weightedOverall: number | null;
    readonly dimensions: Array<{
        readonly name: string;
        readonly score: number | null;
    }>;
    readonly schemaSha256?: string;
    readonly sourceSha256?: string;
    readonly reportKey?: string;
}
/** Compact data-clean card projection. */
export interface CleanPresentationMeta {
    readonly kind: 'data-clean';
    readonly dataset: string;
    readonly workspace?: string;
    readonly inputRows: number;
    readonly outputRows: number;
    readonly removedRows: number;
    readonly ruleCount: number;
    readonly dryRun: boolean;
    readonly outputPath?: string;
    readonly replaced?: boolean;
    readonly outputSha256?: string;
    readonly sourceSha256?: string;
    readonly reportKey?: string;
}
/** Compact data-verify card projection. */
export interface VerifyPresentationMeta {
    readonly kind: 'data-verify';
    readonly dataset: string;
    readonly workspace?: string;
    readonly passed: boolean;
    readonly rows: number;
    readonly ruleTotal: number;
    readonly ruleFailed: number;
    readonly expectationTotal: number;
    readonly expectationFailed: number;
    readonly schemaPassed?: boolean;
    readonly schemaChecks?: {
        readonly passed: number;
        readonly total: number;
    };
    readonly schemaSha256?: string;
    readonly sourceSha256?: string;
    readonly reportKey?: string;
}
/** Compact data-report card projection. */
export interface ReportPresentationMeta {
    readonly kind: 'data-report';
    readonly reportKind?: string;
    readonly key?: string;
    readonly format?: string;
    readonly htmlPath?: string;
    readonly htmlBytes?: number;
    readonly records: Array<{
        readonly key: string;
        readonly kind: string;
        readonly dataset: string;
        readonly at: number;
        readonly workspace?: string;
    }>;
    readonly totalRecords: number;
}
/** Project one profile report. */
export declare function profilePresentationMeta(report: ProfileReport): ProfilePresentationMeta;
/** Project one clean run. */
export declare function cleanPresentationMeta(report: CleanRunReport): CleanPresentationMeta;
/** Project one verify report. */
export declare function verifyPresentationMeta(report: VerifyReport): VerifyPresentationMeta;
/** Project one data_report result. */
export declare function reportPresentationMeta(value: DataReportValue): ReportPresentationMeta;
/** Convert a presentation projection into a lossless JSON value. */
export declare function presentationJson<T>(value: T): JsonValue;
//# sourceMappingURL=presentation.d.ts.map