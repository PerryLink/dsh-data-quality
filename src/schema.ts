/**
 * Declarative table schemas ("data contracts") for the deterministic
 * profiler/verifier. A schema names expected columns, their semantic types,
 * presence/nullability, uniqueness, and simple value constraints. It is pure
 * data: no clock, I/O, RNG, or model calls.
 * @module dsh-data-quality/schema
 */

import { createHash } from 'node:crypto'
import { HarnessError } from '@deepseek-ai/dsh-error'
import { isMissing, parseBoolean, parseDate, parseNumeric, throwIfAborted, type Cell, type Row, type Table } from './dataset.ts'
import { compileUserRegex } from './regex.ts'

/** Semantic column types understood by the schema evaluator. */
export type SchemaColumnType = 'number' | 'date' | 'boolean' | 'string'

/** Normalized declaration of one expected column. */
export interface ColumnSchema {
  /** Semantic type. */
  readonly type: SchemaColumnType
  /** Optional human description (used in generated explanations). */
  readonly description?: string
  /** Whether the column must exist; defaults to true. */
  readonly required: boolean
  /** Whether missing cells are allowed; defaults to true. */
  readonly nullable: boolean
  /** Whether non-missing values must be unique; defaults to false. */
  readonly unique: boolean
  /** Inclusive numeric lower bound (number columns only). */
  readonly min?: number
  /** Inclusive numeric upper bound (number columns only). */
  readonly max?: number
  /** Full regular expression for string values (string columns only). */
  readonly pattern?: string
  /** Optional flags for {@link pattern}. */
  readonly flags?: string
  /** Exact trimmed text values (any column type). */
  readonly enum?: readonly string[]
}

/** Normalized table contract. */
export interface TableSchema {
  /** Schema DSL version; currently always 1. */
  readonly version: 1
  /** Expected columns keyed by name. */
  readonly columns: Readonly<Record<string, ColumnSchema>>
  /** Whether undeclared columns are tolerated; defaults to true. */
  readonly allowExtraColumns: boolean
}

/** Raised for malformed schemas; `code` is `SCHEMA_INVALID`. */
export class SchemaError extends HarnessError {
  /**
   * @param message - actionable detail.
   * @param options - optional cause.
   */
  constructor(message: string, options?: ErrorOptions) {
    super(message, 'SCHEMA_INVALID', options)
    this.name = 'SchemaError'
  }
}

const COLUMN_KEYS = new Set(['type', 'description', 'required', 'nullable', 'unique', 'min', 'max', 'pattern', 'flags', 'enum'])
const SCHEMA_KEYS = new Set(['version', 'columns', 'allowExtraColumns'])
const TYPES = new Set<SchemaColumnType>(['number', 'date', 'boolean', 'string'])

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function rejectUnknownKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>, where: string): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new SchemaError(`${where}: unknown key ${JSON.stringify(key)}`)
  }
}

/**
 * Validate and normalize an untrusted schema object.
 * @param value - parsed JSON value.
 * @param origin - label used in errors.
 * @returns a normalized schema (defaults filled).
 * @throws {SchemaError} on any unsupported or malformed field.
 */
export function parseTableSchema(value: unknown, origin = 'schema'): TableSchema {
  if (!isPlainObject(value)) throw new SchemaError(`${origin}: expected an object`)
  rejectUnknownKeys(value, SCHEMA_KEYS, origin)
  if (value.version !== undefined && value.version !== 1) {
    throw new SchemaError(`${origin}.version: only version 1 is supported (got ${JSON.stringify(value.version)})`)
  }
  const rawColumns = value.columns
  if (!isPlainObject(rawColumns) || Object.keys(rawColumns).length === 0) {
    throw new SchemaError(`${origin}.columns: expected a non-empty object keyed by column name`)
  }
  const columns: Record<string, ColumnSchema> = {}
  for (const [name, raw] of Object.entries(rawColumns)) {
    if (name.trim() === '') throw new SchemaError(`${origin}.columns: column names must not be empty`)
    if (!isPlainObject(raw)) throw new SchemaError(`${origin}.columns[${JSON.stringify(name)}]: expected an object`)
    const columnOrigin = `${origin}.columns[${JSON.stringify(name)}]`
    rejectUnknownKeys(raw, COLUMN_KEYS, columnOrigin)
    if (typeof raw.type !== 'string' || !TYPES.has(raw.type as SchemaColumnType)) {
      throw new SchemaError(`${columnOrigin}.type: expected number, date, boolean, or string`)
    }
    const type = raw.type as SchemaColumnType
    for (const flag of ['required', 'nullable', 'unique'] as const) {
      if (raw[flag] !== undefined && typeof raw[flag] !== 'boolean') {
        throw new SchemaError(`${columnOrigin}.${flag}: expected a boolean`)
      }
    }
    if (raw.description !== undefined && typeof raw.description !== 'string') {
      throw new SchemaError(`${columnOrigin}.description: expected a string`)
    }
    if (raw.min !== undefined || raw.max !== undefined) {
      if (type !== 'number') throw new SchemaError(`${columnOrigin}: min/max are only supported on number columns`)
      for (const bound of ['min', 'max'] as const) {
        if (raw[bound] !== undefined && (typeof raw[bound] !== 'number' || !Number.isFinite(raw[bound]))) {
          throw new SchemaError(`${columnOrigin}.${bound}: expected a finite number`)
        }
      }
      if (typeof raw.min === 'number' && typeof raw.max === 'number' && raw.min > raw.max) {
        throw new SchemaError(`${columnOrigin}: min must not exceed max`)
      }
    }
    if (raw.pattern !== undefined || raw.flags !== undefined) {
      if (type !== 'string') throw new SchemaError(`${columnOrigin}: pattern/flags are only supported on string columns`)
      if (typeof raw.pattern !== 'string') throw new SchemaError(`${columnOrigin}.pattern: expected a string`)
      if (raw.flags !== undefined && typeof raw.flags !== 'string') {
        throw new SchemaError(`${columnOrigin}.flags: expected a string`)
      }
      try {
        compileUserRegex(raw.pattern, typeof raw.flags === 'string' ? raw.flags : '')
      } catch (error) {
        throw new SchemaError(`${columnOrigin}.pattern: ${error instanceof Error ? error.message : String(error)}`, { cause: error })
      }
    }
    if (raw.enum !== undefined) {
      if (!Array.isArray(raw.enum) || raw.enum.length === 0 || raw.enum.some((entry) => typeof entry !== 'string')) {
        throw new SchemaError(`${columnOrigin}.enum: expected a non-empty array of strings`)
      }
    }
    columns[name] = {
      type,
      ...(raw.description === undefined ? {} : { description: raw.description as string }),
      required: raw.required !== false,
      nullable: raw.nullable !== false,
      unique: raw.unique === true,
      ...(raw.min === undefined ? {} : { min: raw.min as number }),
      ...(raw.max === undefined ? {} : { max: raw.max as number }),
      ...(raw.pattern === undefined ? {} : { pattern: raw.pattern as string }),
      ...(typeof raw.flags === 'string' ? { flags: raw.flags } : {}),
      ...(raw.enum === undefined ? {} : { enum: [...(raw.enum as string[])] }),
    }
  }
  if (value.allowExtraColumns !== undefined && typeof value.allowExtraColumns !== 'boolean') {
    throw new SchemaError(`${origin}.allowExtraColumns: expected a boolean`)
  }
  return {
    version: 1,
    columns,
    allowExtraColumns: value.allowExtraColumns !== false,
  }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (isPlainObject(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/**
 * Content digest of a normalized schema, independent of JSON key order.
 * @param schema - normalized schema.
 * @returns 64-hex SHA-256.
 */
export function schemaSha256(schema: TableSchema): string {
  return createHash('sha256').update(stableStringify(schema)).digest('hex')
}

/** One schema-check result. */
export interface SchemaCheckResult {
  readonly check: 'column-present' | 'extra-column' | 'type' | 'not-null' | 'unique' | 'range' | 'pattern' | 'enum'
  readonly column?: string
  readonly passed: boolean
  readonly checkedCount: number
  readonly failedCount: number
  /** 0..1 pass rate; uniqueness/presence/extra-column use binary scoring. */
  readonly score: number
  /** Bounded evidence rows (present only when an evidence limit is supplied). */
  readonly evidence: SchemaEvidenceRow[]
  readonly note?: string
}

/** One failing schema-check row. */
export interface SchemaEvidenceRow {
  readonly rowIndex: number
  readonly values: Record<string, Cell>
}

/** The full result of evaluating a table against a schema. */
export interface SchemaEvaluation {
  /** True when every schema check passed. */
  readonly passed: boolean
  /** Average of check scores, or null when no checks could be evaluated. */
  readonly score: number | null
  /** Checks in deterministic column order. */
  readonly checks: SchemaCheckResult[]
  readonly passedChecks: number
  readonly totalChecks: number
}

function round6(value: number): number {
  return Number(value.toPrecision(6))
}

function textOf(cell: Cell): string {
  if (typeof cell === 'string') return cell.trim()
  if (cell === null) return ''
  if (typeof cell === 'object') return JSON.stringify(cell)
  return String(cell)
}

function cellMatchesType(cell: Cell, type: SchemaColumnType): boolean {
  switch (type) {
    case 'number': return parseNumeric(cell) !== undefined
    case 'date': return parseDate(cell) !== undefined
    case 'boolean': return parseBoolean(cell) !== undefined
    case 'string': return typeof cell === 'string'
  }
}

function evidenceValue(column: string, row: Row): Record<string, Cell> {
  return { [column]: row[column] ?? null }
}

function makePerCellCheck(
  table: Table,
  check: SchemaCheckResult['check'],
  column: string,
  predicate: (cell: Cell) => boolean,
  evidenceRowLimit: number,
  signal: AbortSignal | undefined,
  note?: string,
): SchemaCheckResult {
  let checkedCount = 0
  let failedCount = 0
  const evidence: SchemaEvidenceRow[] = []
  for (const [rowIndex, row] of table.rows.entries()) {
    if (rowIndex % 1024 === 0) throwIfAborted(signal)
    const cell = row[column]
    if (isMissing(cell)) continue
    checkedCount += 1
    if (predicate(cell as Cell)) continue
    failedCount += 1
    if (evidence.length < evidenceRowLimit) evidence.push({ rowIndex, values: evidenceValue(column, row) })
  }
  const score = checkedCount === 0 ? 1 : round6((checkedCount - failedCount) / checkedCount)
  return {
    check,
    column,
    passed: failedCount === 0,
    checkedCount,
    failedCount,
    score,
    evidence,
    ...(note === undefined ? {} : { note }),
  }
}

function uniqueCheck(
  table: Table,
  column: string,
  evidenceRowLimit: number,
  signal: AbortSignal | undefined,
): SchemaCheckResult {
  const seen = new Set<string>()
  let checkedCount = 0
  let failedCount = 0
  const evidence: SchemaEvidenceRow[] = []
  for (const [rowIndex, row] of table.rows.entries()) {
    if (rowIndex % 1024 === 0) throwIfAborted(signal)
    const cell = row[column]
    if (isMissing(cell)) continue
    checkedCount += 1
    const key = textOf(cell as Cell)
    if (seen.has(key)) {
      failedCount += 1
      if (evidence.length < evidenceRowLimit) evidence.push({ rowIndex, values: evidenceValue(column, row) })
    } else {
      seen.add(key)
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
  }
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
export function evaluateSchema(
  table: Table,
  schema: TableSchema,
  options: { evidenceRowLimit?: number | undefined; signal?: AbortSignal | undefined } = {},
): SchemaEvaluation {
  const evidenceRowLimit = options.evidenceRowLimit ?? 0
  const checks: SchemaCheckResult[] = []
  const declared = new Set(Object.keys(schema.columns))
  const tableColumns = new Set(table.columns)
  const schemaNames = Object.keys(schema.columns).sort()
  for (const column of schemaNames) {
    const definition = schema.columns[column] as ColumnSchema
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
        })
      }
      continue
    }
    checks.push({
      check: 'column-present',
      column,
      passed: true,
      checkedCount: 1,
      failedCount: 0,
      score: 1,
      evidence: [],
    })
    const typeCheck = makePerCellCheck(table, 'type', column, (cell) => cellMatchesType(cell, definition.type), evidenceRowLimit, options.signal, `expected ${definition.type}`)
    if (typeCheck.checkedCount > 0) checks.push(typeCheck)
    if (!definition.nullable) {
      let failedCount = 0
      let checkedCount = 0
      const evidence: SchemaEvidenceRow[] = []
      for (const [rowIndex, row] of table.rows.entries()) {
        if (rowIndex % 1024 === 0) throwIfAborted(options.signal)
        checkedCount += 1
        if (!isMissing(row[column])) continue
        failedCount += 1
        if (evidence.length < evidenceRowLimit) evidence.push({ rowIndex, values: evidenceValue(column, row) })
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
        })
      }
    }
    if (definition.unique) checks.push(uniqueCheck(table, column, evidenceRowLimit, options.signal))
    if (definition.min !== undefined || definition.max !== undefined) {
      checks.push(makePerCellCheck(table, 'range', column, (cell) => {
        const value = parseNumeric(cell)
        if (value === undefined) return false
        if (definition.min !== undefined && value < definition.min) return false
        if (definition.max !== undefined && value > definition.max) return false
        return true
      }, evidenceRowLimit, options.signal))
    }
    if (definition.pattern !== undefined) {
      const pattern = compileUserRegex(definition.pattern, definition.flags ?? '')
      checks.push(makePerCellCheck(table, 'pattern', column, (cell) => {
        pattern.lastIndex = 0
        return pattern.test(textOf(cell))
      }, evidenceRowLimit, options.signal))
    }
    if (definition.enum !== undefined) {
      const allowed = new Set(definition.enum)
      checks.push(makePerCellCheck(table, 'enum', column, (cell) => allowed.has(textOf(cell)), evidenceRowLimit, options.signal))
    }
  }
  if (!schema.allowExtraColumns) {
    for (const column of table.columns) {
      if (declared.has(column)) continue
      checks.push({
        check: 'extra-column',
        column,
        passed: false,
        checkedCount: 1,
        failedCount: 1,
        score: 0,
        evidence: [],
        note: `column ${JSON.stringify(column)} is not declared by the schema`,
      })
    }
  }
  const passedChecks = checks.filter((entry) => entry.passed).length
  const score = checks.length === 0
    ? null
    : round6(checks.reduce((sum, entry) => sum + entry.score, 0) / checks.length)
  return {
    passed: checks.every((entry) => entry.passed),
    score,
    checks,
    passedChecks,
    totalChecks: checks.length,
  }
}
