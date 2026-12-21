/**
 * Declarative cleaning rules over a parsed {@link Table}: dedupe, fill-missing,
 * coerce-type, normalize-unit, trim, and map-values. Pure and deterministic —
 * rules apply in array order, each seeing the previous rule's output; every
 * rule logs how many rows it affected. Unknown columns and invalid rule
 * parameters fail loud.
 * @module dsh-data-quality/clean
 */
import { type Row, type Table } from './dataset.js';
import { HarnessError } from '@deepseek-ai/dsh-error';
/** One declarative cleaning rule (discriminated on `rule`). */
export type CleanRule = {
    readonly rule: 'dedupe';
    readonly columns?: readonly string[];
} | {
    readonly rule: 'fill-missing';
    readonly column: string;
    readonly strategy: 'constant' | 'mean' | 'median' | 'forward';
    readonly value?: string | number;
} | {
    readonly rule: 'coerce-type';
    readonly column: string;
    readonly to: 'number' | 'date' | 'boolean';
} | {
    readonly rule: 'normalize-unit';
    readonly column: string;
    readonly factors: Readonly<Record<string, number>>;
} | {
    readonly rule: 'trim';
    readonly columns?: readonly string[];
} | {
    readonly rule: 'map-values';
    readonly column: string;
    readonly map: Readonly<Record<string, string>>;
    readonly else?: 'keep' | 'missing';
};
/** Raised for invalid rules or unknown columns; `message` names the rule index and reason. */
export declare class CleanRuleError extends HarnessError {
    readonly ruleIndex: number;
    /**
     * @param ruleIndex - index of the offending rule in the request array.
     * @param message - actionable human-readable detail.
     */
    constructor(ruleIndex: number, message: string);
}
/** Per-rule audit entry. */
export interface CleanRuleLog {
    readonly ruleIndex: number;
    readonly rule: CleanRule['rule'];
    /** Rows the rule changed (removed, filled, coerced, rewritten, or trimmed). */
    readonly affectedRows: number;
    /** Extra detail, e.g. coerce failure counts. */
    readonly detail: string;
}
/** The cleaning outcome: cleaned table plus the per-rule audit log. */
export interface CleanResult {
    readonly columns: string[];
    readonly rows: Row[];
    readonly logs: CleanRuleLog[];
    readonly inputRows: number;
    readonly outputRows: number;
}
/**
 * Apply cleaning rules in array order; each rule sees the previous output.
 * @param table - the parsed dataset.
 * @param rules - non-empty rule list.
 * @param options - abort signal.
 * @returns the cleaned table plus the per-rule audit log.
 */
export declare function applyCleanRules(table: Table, rules: readonly CleanRule[], options?: {
    signal?: AbortSignal | undefined;
}): CleanResult;
/**
 * Serialize a table back to CSV/TSV text with RFC-4180 quoting and formula
 * neutralization (used when a clean run writes an output file). String cells
 * whose first character can start a spreadsheet formula (`=`, `+`, `-`, `@`,
 * tab, CR, or LF) get a leading `'`, as do header names; plain numbers and
 * booleans are unaffected. Numbers and booleans render via `String`; missing
 * cells render empty.
 * @param columns - column order.
 * @param rows - rows to serialize.
 * @param delimiter - field delimiter.
 * @returns the file text (LF newlines, trailing newline).
 */
export declare function serializeDelimited(columns: readonly string[], rows: readonly Row[], delimiter: string): string;
//# sourceMappingURL=clean.d.ts.map