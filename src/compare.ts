/**
 * Deterministic comparison of two profile reports: row/column drift, schema
 * (column) drift, duplicate-rate drift, and scorecard deltas. Pure data; no
 * I/O or clock. Used by the service command surface.
 * @module dsh-data-quality/compare
 */

import type { ProfileReport } from './profile.ts'
import type { ScorecardDimensionName } from './scorecard.ts'

/** One profile-to-profile comparison. */
export interface ProfileComparison {
  readonly beforeDataset: string
  readonly afterDataset: string
  readonly beforeGeneratedAt: number
  readonly afterGeneratedAt: number
  readonly rowCountDelta: number
  readonly columnCountDelta: number
  readonly duplicateRowsDelta: number
  readonly duplicateRateDelta: number
  readonly addedColumns: readonly string[]
  readonly removedColumns: readonly string[]
  readonly typeChanges: ReadonlyArray<{ readonly column: string; readonly before: string; readonly after: string }>
  readonly scorecard: {
    readonly overallDelta: number | null
    readonly weightedOverallDelta: number | null
    readonly dimensions: ReadonlyArray<{
      readonly name: ScorecardDimensionName
      readonly before: number | null
      readonly after: number | null
      readonly delta: number | null
    }>
  }
}

function delta(before: number | null, after: number | null): number | null {
  return before === null || after === null ? null : Number((after - before).toPrecision(6))
}

/**
 * Compare two profile reports of the same conceptual dataset.
 * @param before - earlier profile.
 * @param after - later profile.
 * @returns deterministic deltas and column drift.
 */
export function compareProfiles(before: ProfileReport, after: ProfileReport): ProfileComparison {
  const beforeColumns = new Map(before.columns.map((column) => [column.name, column]))
  const afterColumns = new Map(after.columns.map((column) => [column.name, column]))
  const addedColumns = [...afterColumns.keys()].filter((column) => !beforeColumns.has(column)).sort()
  const removedColumns = [...beforeColumns.keys()].filter((column) => !afterColumns.has(column)).sort()
  const typeChanges: Array<{ column: string; before: string; after: string }> = []
  for (const [column, afterColumn] of afterColumns) {
    const beforeColumn = beforeColumns.get(column)
    if (beforeColumn === undefined) continue
    if (beforeColumn.inferredType !== afterColumn.inferredType) {
      typeChanges.push({ column, before: beforeColumn.inferredType, after: afterColumn.inferredType })
    }
  }
  return {
    beforeDataset: before.dataset,
    afterDataset: after.dataset,
    beforeGeneratedAt: before.generatedAt,
    afterGeneratedAt: after.generatedAt,
    rowCountDelta: after.rowCount - before.rowCount,
    columnCountDelta: after.columnCount - before.columnCount,
    duplicateRowsDelta: after.duplicateRows - before.duplicateRows,
    duplicateRateDelta: Number((after.duplicateRate - before.duplicateRate).toPrecision(6)),
    addedColumns,
    removedColumns,
    typeChanges,
    scorecard: {
      overallDelta: delta(before.scorecard.overall, after.scorecard.overall),
      weightedOverallDelta: delta(before.scorecard.weightedOverall, after.scorecard.weightedOverall),
      dimensions: before.scorecard.dimensions.map((beforeDimension) => {
        const afterDimension = after.scorecard.dimensions.find((entry) => entry.name === beforeDimension.name)
        return {
          name: beforeDimension.name,
          before: beforeDimension.score,
          after: afterDimension?.score ?? null,
          delta: delta(beforeDimension.score, afterDimension?.score ?? null),
        }
      }),
    },
  }
}

