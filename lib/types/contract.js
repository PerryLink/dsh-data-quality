/**
 * Delivery contract for `data_clean`: a deterministic pre-delivery validation
 * summary (primary-key/type/dedupe row-count comparison plus uniqueness and
 * non-null regression) and the clean before/after profile diff report. Pure —
 * no I/O, no clock, no RNG; timestamps are injected.
 * @module dsh-data-quality/contract
 */
import { isMissing, parseBoolean, parseDate, parseNumeric, throwIfAborted } from "./dataset.js";
import { profileTable } from "./profile.js";
import { REPORT_SCHEMA_VERSION } from "./version.js";
/** Count missing cells in one column of the cleaned output. */
function countMissing(rows, column, signal) {
    let count = 0;
    for (const [index, row] of rows.entries()) {
        if (index % 1024 === 0)
            throwIfAborted(signal);
        if (isMissing(row[column]))
            count += 1;
    }
    return count;
}
/** Count present cells in one column that still fail to parse as the requested type. */
function countNonConforming(rows, column, to, signal) {
    let count = 0;
    for (const [index, row] of rows.entries()) {
        if (index % 1024 === 0)
            throwIfAborted(signal);
        const cell = row[column];
        if (isMissing(cell))
            continue;
        const conforms = to === 'number' ? parseNumeric(cell) !== undefined : to === 'date' ? parseDate(cell) !== undefined : parseBoolean(cell) !== undefined;
        if (!conforms)
            count += 1;
    }
    return count;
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
export function computeCleanContract(result, rules, options = {}) {
    const dedupeRule = rules.find((rule) => rule.rule === 'dedupe');
    const dedupeColumns = dedupeRule === undefined ? null : [...(dedupeRule.columns ?? result.columns)];
    const keyColumns = dedupeColumns ?? result.columns;
    const seen = new Set();
    let remainingDuplicateRows = 0;
    for (const [index, row] of result.rows.entries()) {
        if (index % 1024 === 0)
            throwIfAborted(options.signal);
        const key = JSON.stringify(keyColumns.map((column) => row[column] ?? null));
        if (seen.has(key)) {
            remainingDuplicateRows += 1;
        }
        else {
            seen.add(key);
        }
    }
    const remainingMissing = rules
        .filter((rule) => rule.rule === 'fill-missing')
        .map((rule) => {
        const fill = rule;
        return { column: fill.column, count: countMissing(result.rows, fill.column, options.signal) };
    });
    const typeConformance = rules
        .filter((rule) => rule.rule === 'coerce-type')
        .map((rule) => {
        const coerce = rule;
        return { column: coerce.column, to: coerce.to, invalidCount: countNonConforming(result.rows, coerce.column, coerce.to, options.signal) };
    });
    const columnDecisions = traceColumnDecisions(result, rules);
    return {
        inputRows: result.inputRows,
        outputRows: result.outputRows,
        removedRows: result.inputRows - result.outputRows,
        dedupeColumns,
        uniqueKeys: remainingDuplicateRows === 0,
        remainingDuplicateRows,
        remainingMissing,
        typeConformance,
        columnDecisions,
    };
}
/** The columns a single rule targets (single-column rules target one column; trim/dedupe may target many). */
function ruleColumns(rule, allColumns) {
    switch (rule.rule) {
        case 'fill-missing':
        case 'coerce-type':
        case 'normalize-unit':
        case 'map-values':
            return [rule.column];
        case 'trim':
        case 'dedupe':
            return [...(rule.columns ?? allColumns)];
        default:
            return [];
    }
}
/** Build the per-column decision trace: strategies + affected rows, in dataset column order. */
function traceColumnDecisions(result, rules) {
    const byColumn = new Map();
    for (const [index, rule] of rules.entries()) {
        const log = result.logs[index];
        if (log === undefined)
            continue;
        for (const column of ruleColumns(rule, result.columns)) {
            const list = byColumn.get(column) ?? [];
            list.push({ strategy: rule.rule, affectedRows: log.affectedRows });
            byColumn.set(column, list);
        }
    }
    return result.columns
        .filter((column) => byColumn.has(column))
        .map((column) => ({ column, decisions: byColumn.get(column) }));
}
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
export function computeCleanProfileDiff(input, output, options) {
    const before = profileTable(input, {
        dataset: options.dataset,
        workspace: options.workspace,
        generatedAt: options.generatedAt,
        scorecardWeights: options.scorecardWeights,
        timelinessMaxAgeDays: options.timelinessMaxAgeDays,
        signal: options.signal,
    });
    const after = profileTable(output, {
        dataset: options.dataset,
        workspace: options.workspace,
        generatedAt: options.generatedAt,
        scorecardWeights: options.scorecardWeights,
        timelinessMaxAgeDays: options.timelinessMaxAgeDays,
        signal: options.signal,
    });
    return {
        schemaVersion: REPORT_SCHEMA_VERSION,
        dataset: options.dataset,
        ...(options.workspace === undefined ? {} : { workspace: options.workspace }),
        before,
        after,
        generatedAt: options.generatedAt,
    };
}
//# sourceMappingURL=contract.js.map