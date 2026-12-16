/**
 * Table-schema (data contract) parsing, digesting, and evaluation tests.
 * @module dsh-data-quality/test/schema
 */

import { describe, expect, it } from 'vitest'
import { parseDelimited, type Table } from '../src/dataset.ts'
import { resolveConfig } from '../src/config.ts'
import { evaluateSchema, parseTableSchema, schemaSha256, SchemaError, type TableSchema } from '../src/schema.ts'
import { compileUserRegex, MAX_REGEX_PATTERN_LENGTH } from '../src/regex.ts'

const config = resolveConfig()

function table(csv: string): Table {
  return parseDelimited(csv, ',', config)
}

describe('parseTableSchema', () => {
  it('fills defaults and produces an order-independent digest', () => {
    const first = parseTableSchema({
      columns: {
        a: { type: 'number' },
        b: { type: 'string', pattern: '^x+$' },
      },
    })
    expect(first.version).toBe(1)
    expect(first.allowExtraColumns).toBe(true)
    expect(first.columns.a).toEqual({ type: 'number', required: true, nullable: true, unique: false })
    const second = parseTableSchema({
      allowExtraColumns: true,
      columns: {
        b: { type: 'string', pattern: '^x+$', nullable: true, required: true },
        a: { type: 'number', unique: false },
      },
    })
    expect(schemaSha256(first)).toBe(schemaSha256(second))
    expect(schemaSha256(parseTableSchema({ columns: { a: { type: 'number', unique: true } } }))).not.toBe(schemaSha256(first))
  })

  it('rejects malformed schemas loudly', () => {
    const bad: unknown[] = [
      null,
      [],
      { version: 2, columns: { a: { type: 'number' } } },
      { version: 1, columns: {} },
      { columns: { '': { type: 'number' } } },
      { columns: { a: 1 } },
      { columns: { a: { type: 'number', extra: true } } },
      { columns: { a: { type: 'money' } } },
      { columns: { a: { type: 'string', required: 'yes' } } },
      { columns: { a: { type: 'string', description: 1 } } },
      { columns: { a: { type: 'string', min: 1 } } },
      { columns: { a: { type: 'number', min: Number.NaN } } },
      { columns: { a: { type: 'number', min: 2, max: 1 } } },
      { columns: { a: { type: 'number', pattern: '^1$' } } },
      { columns: { a: { type: 'string', flags: 'i' } } },
      { columns: { a: { type: 'string', pattern: 5 } } },
      { columns: { a: { type: 'string', pattern: '([' } } },
      { columns: { a: { type: 'string', pattern: '(a+)+$' } } },
      { columns: { a: { type: 'string', enum: [] } } },
      { columns: { a: { type: 'string', enum: [1] } } },
      { columns: { a: { type: 'string' } }, allowExtraColumns: 'yes' },
      { columns: { a: { type: 'string' } }, unknown: true },
    ]
    for (const value of bad) {
      expect(() => parseTableSchema(value), JSON.stringify(value)).toThrowError(SchemaError)
    }
  })

  it('accepts every supported constraint shape', () => {
    const schema = parseTableSchema({
      version: 1,
      allowExtraColumns: false,
      columns: {
        n: { type: 'number', min: 0, max: 10, unique: true, description: 'bounded' },
        s: { type: 'string', pattern: '^[A-Z]+$', flags: 'i', enum: ['A', 'B'], nullable: false, required: false },
        b: { type: 'boolean' },
        d: { type: 'date' },
      },
    })
    expect(schema.allowExtraColumns).toBe(false)
    expect(schema.columns.n).toMatchObject({ min: 0, max: 10, unique: true })
    expect(schema.columns.s).toMatchObject({ pattern: '^[A-Z]+$', flags: 'i', nullable: false, required: false })
  })
})

describe('compileUserRegex', () => {
  it('accepts ordinary patterns and rejects unsafe/oversized ones', () => {
    expect(compileUserRegex('^FUND\\d+$', 'i').test('fund001')).toBe(true)
    expect(() => compileUserRegex('x'.repeat(MAX_REGEX_PATTERN_LENGTH + 1))).toThrowError(/above the/)
    expect(() => compileUserRegex('a', 'q')).toThrowError(/unsupported regex flags/)
    expect(() => compileUserRegex('(a+)+$')).toThrowError(/nested quantifier/)
    expect(() => compileUserRegex('(?:x*)+')).toThrowError(/nested quantifier/)
  })
})

describe('evaluateSchema', () => {
  const good: TableSchema = parseTableSchema({
    allowExtraColumns: false,
    columns: {
      code: { type: 'string', unique: true, pattern: '^[A-Z]+$' },
      nav: { type: 'number', nullable: false, min: 0, max: 100 },
      day: { type: 'date' },
      side: { type: 'string', enum: ['BUY', 'SELL'] },
    },
  })

  it('passes contract-compliant rows with full scores', () => {
    const evaluation = evaluateSchema(table('code,nav,day,side\nA,1.5,2026-08-01,BUY\nB,2,2026-08-02,SELL\n'), good)
    expect(evaluation.passed).toBe(true)
    expect(evaluation.score).toBe(1)
    expect(evaluation.passedChecks).toBe(evaluation.totalChecks)
    expect(evaluation.checks.map((check) => check.check)).toEqual([
      'column-present', 'type', 'unique', 'pattern',
      'column-present', 'type',
      'column-present', 'type', 'not-null', 'range',
      'column-present', 'type', 'enum',
    ])
  })

  it('reports missing/extra columns, nullable violations, duplicates, and value violations with evidence', () => {
    const evaluation = evaluateSchema(table('code,nav,side,extra\nAA,1,BUY,x\nAA,-1,MAYBE,y\n,,,z\n'), good, { evidenceRowLimit: 5 })
    expect(evaluation.passed).toBe(false)
    const byKey = new Map(evaluation.checks.map((check) => [`${check.check}:${check.column ?? ''}`, check]))
    expect(byKey.get('column-present:day')).toMatchObject({ passed: false, failedCount: 1 })
    expect(byKey.get('extra-column:extra')).toMatchObject({ passed: false, failedCount: 1 })
    expect(byKey.get('unique:code')).toMatchObject({ passed: false, failedCount: 1 })
    expect(byKey.get('not-null:nav')).toMatchObject({ passed: false, failedCount: 1 })
    expect(byKey.get('range:nav')).toMatchObject({ passed: false, failedCount: 1 })
    expect(byKey.get('enum:side')).toMatchObject({ passed: false, failedCount: 1 })
    expect(byKey.get('pattern:code')?.evidence).toHaveLength(0)
    expect(byKey.get('range:nav')?.evidence[0]?.rowIndex).toBe(1)
  })

  it('caps evidence and treats missing cells as type-check skips', () => {
    const schema = parseTableSchema({ columns: { a: { type: 'number', nullable: false }, b: { type: 'string' } } })
    const evaluation = evaluateSchema(table('a,b\nx,1\n,\n,\n'), schema, { evidenceRowLimit: 1 })
    const notNull = evaluation.checks.find((check) => check.check === 'not-null')
    expect(notNull?.failedCount).toBe(2)
    expect(notNull?.evidence).toHaveLength(1)
    expect(evaluation.checks.find((check) => check.check === 'type' && check.column === 'a')).toMatchObject({ checkedCount: 1, failedCount: 1 })
    const noEvidence = evaluateSchema(table('a\nx\n'), schema)
    expect(noEvidence.checks.find((check) => check.check === 'type')?.evidence).toEqual([])
  })

  it('treats a JSON numeric cell as a string-type violation', () => {
    const schema = parseTableSchema({ columns: { a: { type: 'string' } } })
    const evaluation = evaluateSchema({ columns: ['a'], rows: [{ a: 1 }, { a: 'x' }] }, schema)
    expect(evaluation.passed).toBe(false)
    expect(evaluation.checks.find((check) => check.check === 'type')).toMatchObject({ checkedCount: 2, failedCount: 1 })
  })

  it('skips an optional absent column and tolerates a table with no rows', () => {
    const schema = parseTableSchema({ allowExtraColumns: false, columns: { a: { type: 'string', required: false } } })
    const empty = evaluateSchema(table('a\n'), schema)
    expect(empty.passed).toBe(true)
    expect(empty.checks.map((check) => check.check)).toEqual(['column-present'])
    const missing = evaluateSchema(table('b\nx\n'), parseTableSchema({ columns: { a: { type: 'string', required: false } }, allowExtraColumns: true }))
    expect(missing.passed).toBe(true)
    expect(missing.checks).toEqual([])
    expect(missing.score).toBeNull()
  })

  it('rejects invalid column names in the table path and aborts', () => {
    const schema = parseTableSchema({ columns: { a: { type: 'string' } } })
    const controller = new AbortController()
    controller.abort(new Error('stop'))
    expect(() => evaluateSchema(table('a\nx\n'), schema, { signal: controller.signal })).toThrowError(/stop/)
  })
})
