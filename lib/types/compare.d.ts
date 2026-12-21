/**
 * Deterministic comparison of two profile reports: row/column drift, schema
 * (column) drift, duplicate-rate drift, and scorecard deltas. Pure data; no
 * I/O or clock. Used by the service command surface.
 * @module dsh-data-quality/compare
 */
import type { ProfileReport } from './profile.js';
import type { ScorecardDimensionName } from './scorecard.js';
/** One profile-to-profile comparison. */
export interface ProfileComparison {
    readonly beforeDataset: string;
    readonly afterDataset: string;
    readonly beforeGeneratedAt: number;
    readonly afterGeneratedAt: number;
    readonly rowCountDelta: number;
    readonly columnCountDelta: number;
    readonly duplicateRowsDelta: number;
    readonly duplicateRateDelta: number;
    readonly addedColumns: readonly string[];
    readonly removedColumns: readonly string[];
    readonly typeChanges: ReadonlyArray<{
        readonly column: string;
        readonly before: string;
        readonly after: string;
    }>;
    readonly scorecard: {
        readonly overallDelta: number | null;
        readonly weightedOverallDelta: number | null;
        readonly dimensions: ReadonlyArray<{
            readonly name: ScorecardDimensionName;
            readonly before: number | null;
            readonly after: number | null;
            readonly delta: number | null;
        }>;
    };
}
/**
 * Compare two profile reports of the same conceptual dataset.
 * @param before - earlier profile.
 * @param after - later profile.
 * @returns deterministic deltas and column drift.
 */
export declare function compareProfiles(before: ProfileReport, after: ProfileReport): ProfileComparison;
//# sourceMappingURL=compare.d.ts.map