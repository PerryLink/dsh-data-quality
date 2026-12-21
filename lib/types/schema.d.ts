/**
 * Declarative table schemas ("data contracts") for the deterministic
 * profiler/verifier. A schema names expected columns, their semantic types,
 * presence/nullability, uniqueness, and simple value constraints. It is pure
 * data: no clock, I/O, RNG, or model calls.
 * @module dsh-data-quality/schema
 */
import { HarnessError } from '@deepseek-ai/dsh-error';
import { type Cell, type Table } from './dataset.js';
/** Semantic column types understood by the schema evaluator. */
export type SchemaColumnType = 'number' | 'date' | 'boolean' | 'string';
/** Normalized declaration of one expected column. */
export interface ColumnSchema {
    /** Semantic type. */
    readonly type: SchemaColumnType;
    /** Optional human description (used in generated explanations). */
    readonly description?: string;
    /** Whether the column must exist; defaults to true. */
    readonly required: boolean;
    /** Whether missing cells are allowed; defaults to true. */
    readonly nullable: boolean;
    /** Whether non-missing values must be unique; defaults to false. */
    readonly unique: boolean;
    /** Inclusive numeric lower bound (number columns only). */
    readonly min?: number;
    /** Inclusive numeric upper bound (number columns only). */
    readonly max?: number;
    /** Full regular expression for string values (string columns only). */
    readonly pattern?: string;
    /** Optional flags for {@link pattern}. */
    readonly flags?: string;
    /** Exact trimmed text values (any column type). */
    readonly enum?: readonly string[];
}
/** Normalized table contract. */
export interface TableSchema {
    /** Schema DSL version; currently always 1. */
    readonly version: 1;
    /** Expected columns keyed by name. */
    readonly columns: Readonly<Record<string, ColumnSchema>>;
    /** Whether undeclared columns are tolerated; defaults to true. */
    readonly allowExtraColumns: boolean;
}
/** Raised for malformed schemas; `code` is `SCHEMA_INVALID`. */
export declare class SchemaError extends HarnessError {
    /**
     * @param message - actionable detail.
     * @param options - optional cause.
     */
    constructor(message: string, options?: ErrorOptions);
}
/**
 * Validate and normalize an untrusted schema object.
 * @param value - parsed JSON value.
 * @param origin - label used in errors.
 * @returns a normalized schema (defaults filled).
 * @throws {SchemaError} on any unsupported or malformed field.
 */
export declare function parseTableSchema(value: unknown, origin?: string): TableSchema;
/**
 * Content digest of a normalized schema, independent of JSON key order.
 * @param schema - normalized schema.
 * @returns 64-hex SHA-256.
 */
export declare function schemaSha256(schema: TableSchema): string;
/** One schema-check result. */
export interface SchemaCheckResult {
    readonly check: 'column-present' | 'extra-column' | 'type' | 'not-null' | 'unique' | 'range' | 'pattern' | 'enum';
    readonly column?: string;
    readonly passed: boolean;
    readonly checkedCount: number;
    readonly failedCount: number;
    /** 0..1 pass rate; uniqueness/presence/extra-column use binary scoring. */
    readonly score: number;
    /** Bounded evidence rows (present only when an evidence limit is supplied). */
    readonly evidence: SchemaEvidenceRow[];
    readonly note?: string;
}
/** One failing schema-check row. */
export interface SchemaEvidenceRow {
    readonly rowIndex: number;
    readonly values: Record<string, Cell>;
}
/** The full result of evaluating a table against a schema. */
export interface SchemaEvaluation {
    /** True when every schema check passed. */
    readonly passed: boolean;
    /** Average of check scores, or null when no checks could be evaluated. */
    readonly score: number | null;
    /** Checks in deterministic column order. */
    readonly checks: SchemaCheckResult[];
    readonly passedChecks: number;
    readonly totalChecks: number;
}
/**
 * Evaluate a normalized schema against a parsed table. Missing cells are
 * ignored by type/range/pattern/enum checks and handled by the not-null check
 * when the column is non-nullable; presence and extra-column checks are error
 * conditions with no row evidence.
 * @param table - parsed dataset.
 * @param schema - normalized schema.
 * @param options - evidence cap and abort signal.
 * @returns the schema evaluation.
 */
export declare function evaluateSchema(table: Table, schema: TableSchema, options?: {
    evidenceRowLimit?: number | undefined;
    signal?: AbortSignal | undefined;
}): SchemaEvaluation;
//# sourceMappingURL=schema.d.ts.map