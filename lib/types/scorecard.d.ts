/**
 * DAMA-style six-dimension quality scorecard over a parsed {@link Table}.
 * Pure and deterministic: every rate derives from one full-table pass, the
 * only clock is the injected `now`, and no dimension fabricates a score it
 * cannot defend — `accuracy` stays `null` (undetermined) without a declared
 * schema and `timeliness` stays `null` without date cells.
 * @module dsh-data-quality/scorecard
 */
import { type Table } from './dataset.js';
import type { InferredType } from './profile.js';
import { type TableSchema } from './schema.js';
/** The six scorecard dimension ids, in report order. */
export type ScorecardDimensionName = 'completeness' | 'uniqueness' | 'validity' | 'consistency' | 'timeliness' | 'accuracy';
/** One scorecard dimension: a 0..1 rate, or `null` when it cannot be determined. */
export interface ScorecardDimension {
    readonly name: ScorecardDimensionName;
    /** Rate in [0, 1] rounded to 6 significant digits; `null` = cannot be determined (never fabricated). */
    readonly score: number | null;
    /** Human-readable definition and verdict. */
    readonly note: string;
}
/** The six-dimension quality scorecard (also the profile report's `scorecard` field). */
export interface DataQualityScorecard {
    readonly dimensions: ScorecardDimension[];
    /** Unweighted mean of the determinable (non-null) dimension scores; `null` when none are determinable. */
    readonly overall: number | null;
    /** Weighted mean over the determinable dimensions; `null` when none are determinable or all their weights are 0. */
    readonly weightedOverall: number | null;
}
/**
 * Compute the six-dimension scorecard over a full table:
 * - `completeness` — non-empty cell rate.
 * - `uniqueness` — unique full-row content rate (`1 - duplicateRows / rowCount`).
 * - `validity` — present cells conforming to their column's inferred type.
 * - `consistency` — present cells in their column's dominant format (a date
 *   column's unified `YYYY-MM-DD` vs `YYYY/MM/DD` vs datetime ratio).
 * - `timeliness` — date cells not future-dated relative to the injected `now`.
 * - `accuracy` — declared-schema agreement (limited definition); `null`
 *   (undetermined) without a declared schema — never fabricated.
 * @param table - the parsed dataset (full table, not the sampled cards).
 * @param options - injected clock, duplicate-row count, optional declared schema, optional weights, abort signal.
 * @returns the scorecard.
 */
export declare function computeScorecard(table: Table, options: {
    now: number;
    duplicateRows: number;
    declaredSchema?: Readonly<Record<string, InferredType>> | undefined;
    schema?: TableSchema | undefined;
    weights?: Readonly<Record<ScorecardDimensionName, number>> | undefined;
    timelinessMaxAgeDays?: number | undefined;
    signal?: AbortSignal | undefined;
}): DataQualityScorecard;
//# sourceMappingURL=scorecard.d.ts.map