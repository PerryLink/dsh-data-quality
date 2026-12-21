/**
 * Delivery contract for `data_clean`: a deterministic pre-delivery validation
 * summary (primary-key/type/dedupe row-count comparison plus uniqueness and
 * non-null regression) and the clean before/after profile diff report. Pure —
 * no I/O, no clock, no RNG; timestamps are injected.
 * @module dsh-data-quality/contract
 */
import { type Table } from './dataset.js';
import type { CleanResult, CleanRule } from './clean.js';
import { type ProfileReport } from './profile.js';
import type { ScorecardDimensionName } from './scorecard.js';
/** The pre-delivery contract summary attached to a clean run. */
export interface CleanContractSummary {
    /** Row count before cleaning. */
    readonly inputRows: number;
    /** Row count after cleaning. */
    readonly outputRows: number;
    /** Rows removed across all rules. */
    readonly removedRows: number;
    /** Key columns of the first `dedupe` rule; `null` when no dedupe rule ran (uniqueness then covers full rows). */
    readonly dedupeColumns: string[] | null;
    /** Whether the uniqueness key is free of duplicates in the cleaned output. */
    readonly uniqueKeys: boolean;
    /** Remaining duplicate rows over the uniqueness key in the cleaned output. */
    readonly remainingDuplicateRows: number;
    /** Non-null regression: remaining missing cells in columns a `fill-missing` rule targeted. */
    readonly remainingMissing: Array<{
        readonly column: string;
        readonly count: number;
    }>;
    /** Type regression: remaining non-conforming cells in columns a `coerce-type` rule targeted. */
    readonly typeConformance: Array<{
        readonly column: string;
        readonly to: 'number' | 'date' | 'boolean';
        readonly invalidCount: number;
    }>;
    /** Per-column decision trace: which strategies touched each column and how many rows they affected. */
    readonly columnDecisions: Array<{
        readonly column: string;
        readonly decisions: Array<{
            readonly strategy: string;
            readonly affectedRows: number;
        }>;
    }>;
}
/** The clean before/after profile diff report (persisted under the `clean-diff` report kind). */
export interface CleanProfileDiff {
    /** The persisted-report schema version. */
    readonly schemaVersion: number;
    readonly dataset: string;
    /** Absolute workspace root the dataset was resolved inside, when known. */
    readonly workspace?: string;
    /** Full profile of the input dataset. */
    readonly before: ProfileReport;
    /** Full profile of the cleaned output (including its scorecard). */
    readonly after: ProfileReport;
    readonly generatedAt: number;
}
/**
 * Compute the pre-delivery contract summary from a cleaning run: dedupe
 * before/after row counts, the dedupe key's uniqueness regression, and the
 * non-null/type regressions over the columns the rules targeted.
 * @param result - the cleaning outcome (input/output rows plus cleaned rows).
 * @param rules - the ordered rules that produced `result`.
 * @param options - optional abort signal.
 * @returns the contract summary.
 */
export declare function computeCleanContract(result: CleanResult, rules: readonly CleanRule[], options?: {
    signal?: AbortSignal | undefined;
}): CleanContractSummary;
/**
 * Build the clean before/after profile diff: two full {@link ProfileReport}
 * snapshots (input and cleaned output) under one envelope. Reuses the profile
 * engine so the scorecard and duplicate detection stay consistent across the
 * whole plugin.
 * @param input - the input dataset.
 * @param output - the cleaned dataset.
 * @param options - dataset label, injected timestamp, optional weights, optional abort signal.
 * @returns the diff report.
 */
export declare function computeCleanProfileDiff(input: Table, output: Table, options: {
    dataset: string;
    generatedAt: number;
    workspace?: string | undefined;
    scorecardWeights?: Readonly<Record<ScorecardDimensionName, number>> | undefined;
    timelinessMaxAgeDays?: number | undefined;
    signal?: AbortSignal | undefined;
}): CleanProfileDiff;
//# sourceMappingURL=contract.d.ts.map