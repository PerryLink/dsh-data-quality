/**
 * Presentation bounds for tool-facing canonical values: cell text is truncated
 * so one oversized cell cannot flood the model context. This is a display
 * safety invariant, not a deployment tunable — the durable storage-domain
 * report always keeps full fidelity.
 * @module dsh-data-quality/present
 */
import type { JsonValue } from '@deepseek-ai/dsh-util-values';
/** Maximum characters one cell contributes to a tool-facing row payload. */
export declare const MAX_CELL_TEXT = 120;
/**
 * Truncate one cell for display: long strings are cut with an ellipsis
 * marker; non-strings pass through.
 * @param cell - the cell to bound.
 * @returns the display-safe cell.
 */
export declare function truncateCell(cell: JsonValue): JsonValue;
/**
 * Truncate every string cell of one row.
 * @param row - the row to bound.
 * @returns a display-safe copy.
 */
export declare function truncateRow(row: Record<string, JsonValue>): Record<string, JsonValue>;
//# sourceMappingURL=present.d.ts.map