/**
 * Declarative table schemas ("data contracts") for the deterministic
 * profiler/verifier. A schema names expected columns, their semantic types,
 * presence/nullability, uniqueness, and simple value constraints. It is pure
 * data: no clock, I/O, RNG, or model calls.
 * @module dsh-data-quality/schema
 */
import { createHash } from 'node:crypto';
import { HarnessError } from '@deepseek-ai/dsh-error';
import { isMissing, parseBoolean, parseDate, parseNumeric, throwIfAborted } from "./dataset.js";
import { compileUserRegex } from "./regex.js";
/** Raised for malformed schemas; `code` is `SCHEMA_INVALID`. */
export class SchemaError extends HarnessError {
    /**
     * @param message - actionable detail.
     * @param options - optional cause.
     */
    constructor(message, options) {
        super(message, 'SCHEMA_INVALID', options);
        this.name = 'SchemaError';
    }
}
const COLUMN_KEYS = new Set(['type', 'description', 'required', 'nullable', 'unique', 'min', 'max', 'pattern', 'flags', 'enum']);
const SCHEMA_KEYS = new Set(['version', 'columns', 'allowExtraColumns']);
const TYPES = new Set(['number', 'date', 'boolean', 'string']);
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function rejectUnknownKeys(value, allowed, where) {
    for (const key of Object.keys(value)) {
        if (!allowed.has(key))
            throw new SchemaError(`${where}: unknown key ${JSON.stringify(key)}`);
    }
}
/**
 * Validate and normalize an untrusted schema object.
 * @param value - parsed JSON value.
 * @param origin - label used in errors.
 * @returns a normalized schema (defaults filled).
 * @throws {SchemaError} on any unsupported or malformed field.
 */
export function parseTableSchema(value, origin = 'schema') {
    if (!isPlainObject(value))
        throw new SchemaError(`${origin}: expected an object`);
    rejectUnknownKeys(value, SCHEMA_KEYS, origin);
    if (value.version !== undefined && value.version !== 1) {
        throw new SchemaError(`${origin}.version: only version 1 is supported (got ${JSON.stringify(value.version)})`);
    }
    const rawColumns = value.columns;
    if (!isPlainObject(rawColumns) || Object.keys(rawColumns).length === 0) {
        throw new SchemaError(`${origin}.columns: expected a non-empty object keyed by column name`);
    }
    const columns = {};
    for (const [name, raw] of Object.entries(rawColumns)) {
        if (name.trim() === '')
            throw new SchemaError(`${origin}.columns: column names must not be empty`);
        if (!isPlainObject(raw))
            throw new SchemaError(`${origin}.columns[${JSON.stringify(name)}]: expected an object`);
        const columnOrigin = `${origin}.columns[${JSON.stringify(name)}]`;
        rejectUnknownKeys(raw, COLUMN_KEYS, columnOrigin);
        if (typeof raw.type !== 'string' || !TYPES.has(raw.type)) {
            throw new SchemaError(`${columnOrigin}.type: expected number, date, boolean, or string`);
        }
        const type = raw.type;
        for (const flag of ['required', 'nullable', 'unique']) {
            if (raw[flag] !== undefined && typeof raw[flag] !== 'boolean') {
                throw new SchemaError(`${columnOrigin}.${flag}: expected a boolean`);
            }
        }
        if (raw.description !== undefined && typeof raw.description !== 'string') {
            throw new SchemaError(`${columnOrigin}.description: expected a string`);
        }
        if (raw.min !== undefined || raw.max !== undefined) {
            if (type !== 'number')
                throw new SchemaError(`${columnOrigin}: min/max are only supported on number columns`);
            for (const bound of ['min', 'max']) {
                if (raw[bound] !== undefined && (typeof raw[bound] !== 'number' || !Number.isFinite(raw[bound]))) {
                    throw new SchemaError(`${columnOrigin}.${bound}: expected a finite number`);
                }
            }
            if (typeof raw.min === 'number' && typeof raw.max === 'number' && raw.min > raw.max) {
                throw new SchemaError(`${columnOrigin}: min must not exceed max`);
            }
        }
        if (raw.pattern !== undefined || raw.flags !== undefined) {
            if (type !== 'string')
                throw new SchemaError(`${columnOrigin}: pattern/flags are only supported on string columns`);
            if (typeof raw.pattern !== 'string')
                throw new SchemaError(`${columnOrigin}.pattern: expected a string`);
            if (raw.flags !== undefined && typeof raw.flags !== 'string') {
                throw new SchemaError(`${columnOrigin}.flags: expected a string`);
            }
            try {
                compileUserRegex(raw.pattern, typeof raw.flags === 'string' ? raw.flags : '');
            }
            catch (error) {
                throw new SchemaError(`${columnOrigin}.pattern: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
            }
        }
        if (raw.enum !== undefined) {
            if (!Array.isArray(raw.enum) || raw.enum.length === 0 || raw.enum.some((entry) => typeof entry !== 'string')) {
                throw new SchemaError(`${columnOrigin}.enum: expected a non-empty array of strings`);
            }
        }
        columns[name] = {
            type,
            ...(raw.description === undefined ? {} : { description: raw.description }),
            required: raw.required !== false,
            nullable: raw.nullable !== false,
            unique: raw.unique === true,
            ...(raw.min === undefined ? {} : { min: raw.min }),
            ...(raw.max === undefined ? {} : { max: raw.max }),
            ...(raw.pattern === undefined ? {} : { pattern: raw.pattern }),
            ...(typeof raw.flags === 'string' ? { flags: raw.flags } : {}),
            ...(raw.enum === undefined ? {} : { enum: [...raw.enum] }),
        };
    }
    if (value.allowExtraColumns !== undefined && typeof value.allowExtraColumns !== 'boolean') {
        throw new SchemaError(`${origin}.allowExtraColumns: expected a boolean`);
    }
    return {
        version: 1,
        columns,
        allowExtraColumns: value.allowExtraColumns !== false,
    };
}
function stableStringify(value) {
    if (Array.isArray(value))
        return `[${value.map(stableStringify).join(',')}]`;
    if (isPlainObject(value)) {
        return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value);
}
/**
 * Content digest of a normalized schema, independent of JSON key order.
 * @param schema - normalized schema.
 * @returns 64-hex SHA-256.
 */
export function schemaSha256(schema) {
    return createHash('sha256').update(stableStringify(schema)).digest('hex');
}
function round6(value) {
    return Number(value.toPrecision(6));
}
function textOf(cell) {
    if (typeof cell === 'string')
        return cell.trim();
    if (cell === null)
        return '';
    if (typeof cell === 'object')
        return JSON.stringify(cell);
    return String(cell);
}
function cellMatchesType(cell, type) {
    switch (type) {
        case 'number': return parseNumeric(cell) !== undefined;
        case 'date': return parseDate(cell) !== undefined;
        case 'boolean': return parseBoolean(cell) !== undefined;
        case 'string': return typeof cell === 'string';
    }
}
function evidenceValue(column, row) {
    return { [column]: row[column] ?? null };
}
function makePerCellCheck(table, check, column, predicate, evidenceRowLimit, signal, note) {
    let checkedCount = 0;
    let failedCount = 0;
    const evidence = [];
    for (const [rowIndex, row] of table.rows.entries()) {
        if (rowIndex % 1024 === 0)
            throwIfAborted(signal);
        const cell = row[column];
        if (isMissing(cell))
            continue;
        checkedCount += 1;
        if (predicate(cell))
            continue;
        failedCount += 1;
        if (evidence.length < evidenceRowLimit)
            evidence.push({ rowIndex, values: evidenceValue(column, row) });
    }
    const score = checkedCount === 0 ? 1 : round6((checkedCount - failedCount) / checkedCount);
    return {
        check,
        column,
        passed: failedCount === 0,
        checkedCount,
        failedCount,
        score,
        evidence,
        ...(note === undefined ? {} : { note }),
    };
}
function uniqueCheck(table, column, evidenceRowLimit, signal) {
    const seen = new Set();
    let checkedCount = 0;
    let failedCount = 0;
    const evidence = [];
    for (const [rowIndex, row] of table.rows.entries()) {
        if (rowIndex % 1024 === 0)
            throwIfAborted(signal);
        const cell = row[column];
        if (isMissing(cell))
            continue;
        checkedCount += 1;
        const key = textOf(cell);
        if (seen.has(key)) {
            failedCount += 1;
            if (evidence.length < evidenceRowLimit)
                evidence.push({ rowIndex, values: evidenceValue(column, row) });
        }
        else {
            seen.add(key);
        }
    }
    return {
        check: 'unique',
        column,
        passed: failedCount === 0,
        checkedCount,
        failedCount,
        score: failedCount === 0 ? 1 : 0,
        evidence,
    };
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
export function evaluateSchema(table, schema, options = {}) {
    const evidenceRowLimit = options.evidenceRowLimit ?? 0;
    const checks = [];
    const declared = new Set(Object.keys(schema.columns));
    const tableColumns = new Set(table.columns);
    const schemaNames = Object.keys(schema.columns).sort();
    for (const column of schemaNames) {
        const definition = schema.columns[column];
        if (!tableColumns.has(column)) {
            if (definition.required) {
                checks.push({
                    check: 'column-present',
                    column,
                    passed: false,
                    checkedCount: 1,
                    failedCount: 1,
                    score: 0,
                    evidence: [],
                    note: `required column ${JSON.stringify(column)} is missing`,
                });
            }
            continue;
        }
        checks.push({
            check: 'column-present',
            column,
            passed: true,
            checkedCount: 1,
            failedCount: 0,
            score: 1,
            evidence: [],
        });
        const typeCheck = makePerCellCheck(table, 'type', column, (cell) => cellMatchesType(cell, definition.type), evidenceRowLimit, options.signal, `expected ${definition.type}`);
        if (typeCheck.checkedCount > 0)
            checks.push(typeCheck);
        if (!definition.nullable) {
            let failedCount = 0;
            let checkedCount = 0;
            const evidence = [];
            for (const [rowIndex, row] of table.rows.entries()) {
                if (rowIndex % 1024 === 0)
                    throwIfAborted(options.signal);
                checkedCount += 1;
                if (!isMissing(row[column]))
                    continue;
                failedCount += 1;
                if (evidence.length < evidenceRowLimit)
                    evidence.push({ rowIndex, values: evidenceValue(column, row) });
            }
            if (checkedCount > 0) {
                checks.push({
                    check: 'not-null',
                    column,
                    passed: failedCount === 0,
                    checkedCount,
                    failedCount,
                    score: round6((checkedCount - failedCount) / checkedCount),
                    evidence,
                });
            }
        }
        if (definition.unique)
            checks.push(uniqueCheck(table, column, evidenceRowLimit, options.signal));
        if (definition.min !== undefined || definition.max !== undefined) {
            checks.push(makePerCellCheck(table, 'range', column, (cell) => {
                const value = parseNumeric(cell);
                if (value === undefined)
                    return false;
                if (definition.min !== undefined && value < definition.min)
                    return false;
                if (definition.max !== undefined && value > definition.max)
                    return false;
                return true;
            }, evidenceRowLimit, options.signal));
        }
        if (definition.pattern !== undefined) {
            const pattern = compileUserRegex(definition.pattern, definition.flags ?? '');
            checks.push(makePerCellCheck(table, 'pattern', column, (cell) => {
                pattern.lastIndex = 0;
                return pattern.test(textOf(cell));
            }, evidenceRowLimit, options.signal));
        }
        if (definition.enum !== undefined) {
            const allowed = new Set(definition.enum);
            checks.push(makePerCellCheck(table, 'enum', column, (cell) => allowed.has(textOf(cell)), evidenceRowLimit, options.signal));
        }
    }
    if (!schema.allowExtraColumns) {
        for (const column of table.columns) {
            if (declared.has(column))
                continue;
            checks.push({
                check: 'extra-column',
                column,
                passed: false,
                checkedCount: 1,
                failedCount: 1,
                score: 0,
                evidence: [],
                note: `column ${JSON.stringify(column)} is not declared by the schema`,
            });
        }
    }
    const passedChecks = checks.filter((entry) => entry.passed).length;
    const score = checks.length === 0
        ? null
        : round6(checks.reduce((sum, entry) => sum + entry.score, 0) / checks.length);
    return {
        passed: checks.every((entry) => entry.passed),
        score,
        checks,
        passedChecks,
        totalChecks: checks.length,
    };
}
//# sourceMappingURL=schema.js.map