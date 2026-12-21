/**
 * Declarative verification rules over a parsed {@link Table} (not-null,
 * unique, range, regex, enum, cross-column, freshness) plus the frozen
 * citation-checking semantics for `ctx.dataQuality.verifyCitations`. Pure and
 * deterministic: the freshness clock is injected, numeric comparison never
 * uses raw `===`, and evidence rows are capped by config.
 * @module dsh-data-quality/verify
 */
import { type Cell, type DocumentRoot, type Table } from './dataset.js';
import type { CitationCheckRequest, CitationCheckResult } from './service.js';
import { HarnessError } from '@deepseek-ai/dsh-error';
import { type SchemaEvaluation, type TableSchema } from './schema.js';
import type { DatasetSourceInfo } from './dataset.js';
/** One declarative verification rule (discriminated on `rule`). */
export type VerifyRule = {
    readonly rule: 'not-null';
    readonly column: string;
} | {
    readonly rule: 'unique';
    readonly columns: readonly string[];
} | {
    readonly rule: 'range';
    readonly column: string;
    readonly min?: number;
    readonly max?: number;
} | {
    readonly rule: 'regex';
    readonly column: string;
    readonly pattern: string;
    readonly flags?: string;
} | {
    readonly rule: 'enum';
    readonly column: string;
    readonly values: readonly string[];
} | {
    readonly rule: 'cross-column';
    readonly left: string;
    readonly op: '<' | '<=' | '==' | '!=' | '>=' | '>';
    readonly rightColumn?: string;
    readonly value?: number | string;
} | {
    readonly rule: 'freshness';
    readonly column: string;
    readonly maxAgeDays: number;
    readonly asOf?: string;
};
/** Raised for invalid rules; `message` names the rule index and reason. */
export declare class VerifyRuleError extends HarnessError {
    readonly ruleIndex: number;
    /**
     * @param ruleIndex - index of the offending rule in the request array.
     * @param message - actionable human-readable detail.
     */
    constructor(ruleIndex: number, message: string);
}
/** The metrics a verification expectation can reconcile. */
export type VerifyMetric = 'rowCount' | 'columnSum' | 'columnMean' | 'uniqueCount' | 'nullCount' | 'missingRate' | 'duplicateRate' | 'distinctCount' | 'columnCount' | 'schemaConformance';
/** One metric expectation: an expected value plus an optional relative tolerance. */
export interface VerifyExpectation {
    readonly metric: VerifyMetric;
    /** Required for metrics that address one column. */
    readonly column?: string;
    readonly expected: number;
    /** Optional relative tolerance in [0, 1]; falls back to the configured `defaultTolerance`. */
    readonly tolerance?: number;
    /** Comparison against the expected value; defaults to `==`. */
    readonly comparator?: '==' | '<=' | '>=' | '<' | '>';
}
/** One expectation's reconciliation outcome. */
export interface VerifyExpectationResult {
    readonly metric: VerifyMetric;
    /** Absent for `rowCount`. */
    readonly column?: string;
    readonly expected: number;
    readonly actual: number;
    readonly tolerance: number;
    /** The comparison operator applied. */
    readonly comparator: '==' | '<=' | '>=' | '<' | '>';
    readonly passed: boolean;
}
/** Raised for invalid expectations; `message` names the expectation index and reason. */
export declare class VerifyExpectationError extends HarnessError {
    readonly expectationIndex: number;
    /**
     * @param expectationIndex - index of the offending expectation in the request array.
     * @param message - actionable human-readable detail.
     */
    constructor(expectationIndex: number, message: string);
}
/** One failing row's evidence (capped per rule by `evidenceRowLimit`). */
export interface VerifyEvidenceRow {
    /** 0-based data row index. */
    readonly rowIndex: number;
    /** Only the columns the rule inspected. */
    readonly values: Record<string, Cell>;
}
/** One rule's outcome. */
export interface VerifyRuleResult {
    readonly ruleIndex: number;
    readonly rule: VerifyRule['rule'];
    readonly passed: boolean;
    /** Rows the predicate rejected. */
    readonly failedCount: number;
    /** Rows the predicate ran over. */
    readonly checkedCount: number;
    /** First `evidenceRowLimit` failing rows. */
    readonly evidence: VerifyEvidenceRow[];
}
/** The full verify report (also the persisted and tool-returned value). */
export interface VerifyReport {
    /** The persisted-report schema version. */
    readonly schemaVersion: number;
    readonly dataset: string;
    /** Absolute workspace root the dataset was resolved inside, when known. */
    readonly workspace?: string;
    readonly passed: boolean;
    readonly rowCount: number;
    readonly rules: VerifyRuleResult[];
    /** Metric-reconciliation outcomes (empty when no expectations were given). */
    readonly expectations: VerifyExpectationResult[];
    /** Custom-schema evaluation, when a schema was supplied. */
    readonly schema?: SchemaEvaluation;
    /** SHA-256 of the active custom schema, when one was supplied. */
    readonly schemaSha256?: string;
    /** Source identity of the parsed file (hash, size, format, optional Office conversion). */
    readonly source?: DatasetSourceInfo;
    /** Storage-domain key of the persisted report, when persistence is on (set by the provider). */
    readonly reportKey?: string;
    /** Injected generation timestamp (epoch ms). */
    readonly generatedAt: number;
}
/**
 * Reconcile each expectation against its deterministic actual value. A
 * mismatch is a normal `passed: false` result, never a thrown error; invalid
 * metrics, columns, and tolerances fail loud.
 * @param table - the parsed dataset.
 * @param expectations - the expectations to reconcile.
 * @param defaultTolerance - configured fallback relative tolerance.
 * @param signal - optional abort signal.
 * @returns one outcome per expectation.
 */
export declare function verifyExpectations(table: Table, expectations: readonly VerifyExpectation[], defaultTolerance: number, signal?: AbortSignal, context?: {
    schema?: TableSchema | undefined;
    schemaEvaluation?: SchemaEvaluation | undefined;
}): VerifyExpectationResult[];
/**
 * Apply verification rules over a parsed table. A missing cell fails every
 * rule that reads it. The overall `passed` is the conjunction of rule passes
 * and expectation passes; a failing dataset is a normal result, never a
 * thrown error.
 * @param table - the parsed dataset.
 * @param rules - non-empty rule list.
 * @param options - evidence cap, injected clock for `freshness`, optional expectations, default tolerance, abort signal.
 * @returns the verify report (without the dataset label; the caller adds it).
 */
export declare function verifyTable(table: Table, rules: readonly VerifyRule[], options: {
    evidenceRowLimit: number;
    now: () => number;
    signal?: AbortSignal | undefined;
    expectations?: readonly VerifyExpectation[] | undefined;
    defaultTolerance?: number | undefined;
    schema?: TableSchema | undefined;
}): Omit<VerifyReport, 'dataset'>;
/** Human-readable verify summary for the tool's Native render. */
export declare function renderVerifyText(report: VerifyReport): string;
/** One parsed locator segment: an object key plus optional array indices. */
interface LocatorSegment {
    readonly key: string | undefined;
    readonly indices: readonly number[];
}
/**
 * Parse a JSON-path-ish locator (`rows[3].nav`, `summary.annualReturn`,
 * `[0].value`) into walk segments. Throws on unparsable input.
 * @param locator - the citation's path string.
 * @returns ordered walk segments.
 */
export declare function parseLocator(locator: string): LocatorSegment[];
/**
 * The frozen citation-checking semantics: locate each citation's `path` in the
 * dataset document, then compare. Numbers compare with relative `tolerance`
 * (falling back to `defaultTolerance`); strings compare exactly. A missing
 * location is `not-found`; an incomparable actual/cited type pair is
 * `unverifiable`.
 * @param root - the loaded dataset document.
 * @param citations - citations to check.
 * @param defaultTolerance - configured fallback relative tolerance.
 * @returns one result per citation, ids echoed.
 */
export declare function checkCitations(root: DocumentRoot, citations: CitationCheckRequest['citations'], defaultTolerance: number): CitationCheckResult;
export {};
//# sourceMappingURL=verify.d.ts.map