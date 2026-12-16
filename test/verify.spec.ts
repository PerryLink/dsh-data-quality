/**
 * Verification-rules engine tests: every rule type has at least one positive
 * and one negative case; evidence capping, rule validation, and the freshness
 * clock injection.
 * @module dsh-data-quality/test/verify.spec
 */

import { describe, expect, it } from 'vitest'
import { renderVerifyText, verifyExpectations, verifyTable, VerifyExpectationError, VerifyRuleError, type VerifyExpectation, type VerifyRule } from '../src/verify.ts'
import { parseDelimited, type Table } from '../src/dataset.ts'
import { resolveConfig } from '../src/config.ts'

const config = resolveConfig()
/** Fixed clock: 2026-08-15T00:00:00Z. */
const NOW = Date.UTC(2026, 7, 15)

/** Run rules over CSV text. */
function run(csv: string, rules: readonly VerifyRule[], evidenceRowLimit = config.evidenceRowLimit) {
  return verifyTable(parseDelimited(csv, ',', config), rules, { evidenceRowLimit, now: () => NOW })
}

/** Run expectations over CSV text. */
function runExpectations(csv: string, expectations: readonly VerifyExpectation[], defaultTolerance = config.defaultTolerance) {
  return verifyExpectations(parseDelimited(csv, ',', config), expectations, defaultTolerance)
}

describe('not-null', () => {
  it('passes a fully present column', () => {
    const result = run('a\n1\n2\n', [{ rule: 'not-null', column: 'a' }])
    expect(result.passed).toBe(true)
    expect(result.rules[0]?.failedCount).toBe(0)
  })

  it('fails missing cells with evidence', () => {
    const result = run('a,b\n1,x\n,y\n  ,z\n', [{ rule: 'not-null', column: 'a' }])
    expect(result.passed).toBe(false)
    const rule = result.rules[0]
    expect(rule?.failedCount).toBe(2)
    expect(rule?.evidence).toHaveLength(2)
    expect(rule?.evidence[0]?.rowIndex).toBe(1)
  })

  it('fails loud on an unknown column', () => {
    expect(() => run('a\n1\n', [{ rule: 'not-null', column: 'nope' }])).toThrowError(VerifyRuleError)
    expect(() => run('a\n1\n', [{ rule: 'not-null', column: 'nope' }])).toThrowError(/unknown column/)
  })
})

describe('unique', () => {
  it('passes distinct keys', () => {
    const result = run('a,b\n1,x\n2,x\n', [{ rule: 'unique', columns: ['a'] }])
    expect(result.passed).toBe(true)
  })

  it('fails every row of a duplicated key group', () => {
    const result = run('a,b\n1,x\n1,y\n2,z\n', [{ rule: 'unique', columns: ['a'] }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(2)
  })

  it('treats repeated missing keys as duplicates', () => {
    const result = run('a,b\n,x\n,y\n1,z\n', [{ rule: 'unique', columns: ['a'] }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(2)
  })
})

describe('range', () => {
  it('passes values inside the inclusive bounds', () => {
    const result = run('a\n0\n5\n10\n', [{ rule: 'range', column: 'a', min: 0, max: 10 }])
    expect(result.passed).toBe(true)
  })

  it('fails out-of-range, unparseable, and missing cells', () => {
    const result = run('a,b\n-1,x\nabc,x\n,x\n7,x\n', [{ rule: 'range', column: 'a', min: 0, max: 10 }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(3)
  })

  it('fails loud without any bound', () => {
    expect(() => run('a\n1\n', [{ rule: 'range', column: 'a' }])).toThrowError(/at least one of min\/max/)
  })
})

describe('regex', () => {
  it('passes matching cells', () => {
    const result = run('a\nFUND001\nFUND002\n', [{ rule: 'regex', column: 'a', pattern: '^FUND\\d{3}$' }])
    expect(result.passed).toBe(true)
  })

  it('fails non-matching and missing cells', () => {
    const result = run('a,b\nFUND001,x\nfund002,y\n,z\n', [{ rule: 'regex', column: 'a', pattern: '^FUND' }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(2)
  })

  it('honors flags and rejects invalid patterns loudly', () => {
    expect(run('a\nfund001\n', [{ rule: 'regex', column: 'a', pattern: '^FUND', flags: 'i' }]).passed).toBe(true)
    expect(() => run('a\n1\n', [{ rule: 'regex', column: 'a', pattern: '([' }])).toThrowError(/invalid regex/)
  })
})

describe('enum', () => {
  it('passes allowed values', () => {
    const result = run('c\nCNY\nHKD\n', [{ rule: 'enum', column: 'c', values: ['CNY', 'HKD'] }])
    expect(result.passed).toBe(true)
  })

  it('fails unlisted and missing values', () => {
    const result = run('c,b\ncny,x\n,y\n', [{ rule: 'enum', column: 'c', values: ['CNY'] }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(2)
  })

  it('fails loud on an empty values list', () => {
    expect(() => run('a\n1\n', [{ rule: 'enum', column: 'a', values: [] }])).toThrowError(/non-empty values/)
  })
})

describe('cross-column', () => {
  it('passes startDate < endDate', () => {
    const result = run('s,e\n2026-08-01,2026-08-02\n', [{ rule: 'cross-column', left: 's', op: '<', rightColumn: 'e' }])
    expect(result.passed).toBe(true)
  })

  it('fails inverted dates and missing sides', () => {
    const result = run('s,e,b\n2026-08-03,2026-08-02,x\n,y,z\n', [{ rule: 'cross-column', left: 's', op: '<', rightColumn: 'e' }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(2)
  })

  it('compares against a literal value with numeric tolerance', () => {
    const result = run('a\n1.0000000000001\n', [{ rule: 'cross-column', left: 'a', op: '==', value: 1 }])
    expect(result.passed).toBe(true)
  })

  it('uses string equality for == on non-numeric cells', () => {
    expect(run('a\nCNY\n', [{ rule: 'cross-column', left: 'a', op: '==', value: 'CNY' }]).passed).toBe(true)
    expect(run('a\ncny\n', [{ rule: 'cross-column', left: 'a', op: '==', value: 'CNY' }]).passed).toBe(false)
  })

  it('fails loud when both or neither of rightColumn/value is given', () => {
    expect(() => run('a\n1\n', [{ rule: 'cross-column', left: 'a', op: '<' }])).toThrowError(/exactly one/)
    expect(() => run('a\n1\n', [{ rule: 'cross-column', left: 'a', op: '<', rightColumn: 'a', value: 1 }])).toThrowError(/exactly one/)
  })
})

describe('freshness', () => {
  it('passes recent dates against the injected clock', () => {
    const result = run('d\n2026-08-10\n2026-08-15\n', [{ rule: 'freshness', column: 'd', maxAgeDays: 30 }])
    expect(result.passed).toBe(true)
  })

  it('fails stale, missing, and unparseable dates', () => {
    const result = run('d,b\n2026-01-01,x\n,y\nnot-a-date,z\n', [{ rule: 'freshness', column: 'd', maxAgeDays: 30 }])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.failedCount).toBe(3)
  })

  it('honors an explicit asOf', () => {
    const result = run('d\n2026-08-01\n', [{ rule: 'freshness', column: 'd', maxAgeDays: 3, asOf: '2026-08-10' }])
    expect(result.passed).toBe(false)
  })

  it('fails loud on a bad asOf or non-positive maxAgeDays', () => {
    expect(() => run('d\n2026-08-01\n', [{ rule: 'freshness', column: 'd', maxAgeDays: 3, asOf: 'oops' }])).toThrowError(/asOf/)
    expect(() => run('d\n2026-08-01\n', [{ rule: 'freshness', column: 'd', maxAgeDays: 0 }])).toThrowError(/maxAgeDays/)
  })
})

describe('engine behavior', () => {
  it('overall passed is the conjunction of rule passes and never throws for data failures', () => {
    const result = run('a,b\n1,x\n,y\n', [
      { rule: 'not-null', column: 'a' },
      { rule: 'not-null', column: 'b' },
    ])
    expect(result.passed).toBe(false)
    expect(result.rules[0]?.passed).toBe(false)
    expect(result.rules[1]?.passed).toBe(true)
  })

  it('caps evidence rows at the configured limit', () => {
    const csv = `a,b\n${Array.from({ length: 30 }, (_, i) => `,${i}`).join('\n')}\n`
    const result = run(csv, [{ rule: 'not-null', column: 'a' }], 5)
    expect(result.rules[0]?.failedCount).toBe(30)
    expect(result.rules[0]?.evidence).toHaveLength(5)
  })

  it('rejects an empty rule list and unknown rule types', () => {
    expect(() => run('a\n1\n', [])).toThrowError(/non-empty/)
    expect(() => run('a\n1\n', [{ rule: 'voodoo' } as unknown as VerifyRule])).toThrowError(/unknown rule type/)
  })

  it('renders a human-readable summary', () => {
    const result = run('a,b\n1,x\n,y\n', [{ rule: 'not-null', column: 'a' }])
    const text = renderVerifyText({ dataset: 't.csv', ...result })
    expect(text).toContain('FAILED')
    expect(text).toContain('row 1')
  })
})

describe('expectations (metric reconciliation)', () => {
  const table = 'a,b\n1,10\n2,20\n3,30\n'

  it('reconciles rowCount exactly', () => {
    const results = runExpectations(table, [{ metric: 'rowCount', expected: 3 }])
    expect(results[0]).toMatchObject({ metric: 'rowCount', actual: 3, expected: 3, passed: true })
  })

  it('reports a mismatch with actual/expected/tolerance detail', () => {
    const results = runExpectations(table, [{ metric: 'rowCount', expected: 4 }])
    expect(results[0]?.passed).toBe(false)
    expect(results[0]?.actual).toBe(3)
    expect(results[0]?.expected).toBe(4)
    expect(results[0]?.tolerance).toBe(config.defaultTolerance)
  })

  it('reconciles columnSum and columnMean', () => {
    const results = runExpectations(table, [
      { metric: 'columnSum', column: 'b', expected: 60 },
      { metric: 'columnMean', column: 'b', expected: 20 },
    ])
    expect(results[0]?.passed).toBe(true)
    expect(results[0]?.actual).toBe(60)
    expect(results[1]?.passed).toBe(true)
    expect(results[1]?.actual).toBe(20)
  })

  it('reconciles uniqueCount and nullCount', () => {
    const results = runExpectations('a,b\n1,x\n2,y\n1,z\n,\n', [
      { metric: 'uniqueCount', column: 'a', expected: 2 },
      { metric: 'nullCount', column: 'a', expected: 1 },
    ])
    expect(results[0]?.passed).toBe(true)
    expect(results[0]?.actual).toBe(2)
    expect(results[1]?.passed).toBe(true)
    expect(results[1]?.actual).toBe(1)
  })

  it('uses relative tolerance and falls back to the default', () => {
    // 100000010 vs 100000000 differs by 10 (1e-7 relative); tolerance 1e-6 passes, 1e-9 fails.
    const loose = runExpectations('a\n100000010\n', [{ metric: 'columnSum', column: 'a', expected: 100000000, tolerance: 1e-6 }])
    expect(loose[0]?.passed).toBe(true)
    const tight = runExpectations('a\n100000010\n', [{ metric: 'columnSum', column: 'a', expected: 100000000 }])
    expect(tight[0]?.passed).toBe(false)
  })

  it('fails loud on invalid metric, column, and tolerance', () => {
    expect(() => runExpectations(table, [{ metric: 'median', column: 'a', expected: 1 } as unknown as VerifyExpectation])).toThrowError(VerifyExpectationError)
    expect(() => runExpectations(table, [{ metric: 'columnSum', column: 'nope', expected: 1 }])).toThrowError(/unknown column/)
    expect(() => runExpectations(table, [{ metric: 'columnSum', column: 'a', expected: 1, tolerance: 2 }])).toThrowError(/tolerance/)
    expect(() => runExpectations(table, [{ metric: 'columnSum', expected: 1 }])).toThrowError(/requires a column/)
    expect(() => runExpectations(table, [{ metric: 'rowCount', column: 'a', expected: 1 }])).toThrowError(/takes no column/)
  })

  it('expectations join the overall verdict and are never capped by evidenceRowLimit', () => {
    const many = Array.from({ length: 40 }, () => ({ metric: 'rowCount', expected: 3 }) as VerifyExpectation)
    const result = verifyTable(parseDelimited(table, ',', config), [{ rule: 'not-null', column: 'a' }], {
      evidenceRowLimit: 1,
      now: () => NOW,
      expectations: many,
    })
    expect(result.expectations).toHaveLength(40)
    expect(result.passed).toBe(true)

    const failing = verifyTable(parseDelimited(table, ',', config), [{ rule: 'not-null', column: 'a' }], {
      evidenceRowLimit: 1,
      now: () => NOW,
      expectations: [{ metric: 'rowCount', expected: 99 }],
    })
    expect(failing.passed).toBe(false)
    expect(failing.rules[0]?.passed).toBe(true)
    expect(failing.expectations[0]?.passed).toBe(false)
  })
})

describe('quality-gate comparators and validation', () => {
  it('evaluates every numeric, date, and string cross-column operator', () => {
    const numeric = parseDelimited('a\n1\n', ',', config)
    for (const [op, value] of [['<', 2], ['<=', 1], ['>', 0], ['>=', 1], ['==', 1], ['!=', 2]] as const) {
      expect(verifyTable(numeric, [{ rule: 'cross-column', left: 'a', op, value }], { evidenceRowLimit: 1, now: () => NOW }).passed, `numeric ${op}`).toBe(true)
    }
    const dates = parseDelimited('d\n2026-01-01\n', ',', config)
    for (const [op, value] of [['<', '2026-01-02'], ['<=', '2026-01-01'], ['>', '2025-12-31'], ['>=', '2026-01-01'], ['==', '2026-01-01'], ['!=', '2026-01-02']] as const) {
      expect(verifyTable(dates, [{ rule: 'cross-column', left: 'd', op, value }], { evidenceRowLimit: 1, now: () => NOW }).passed, `date ${op}`).toBe(true)
    }
    const text = parseDelimited('s\nfoo\n', ',', config)
    for (const [op, value, expected] of [['==', 'foo', true], ['!=', 'bar', true], ['<', 'zzz', false]] as const) {
      expect(verifyTable(text, [{ rule: 'cross-column', left: 's', op, value }], { evidenceRowLimit: 1, now: () => NOW }).passed, `text ${op}`).toBe(expected)
    }
  })

  it('renders regex text for JSON object/number/boolean cells', () => {
    const table: Table = { columns: ['x'], rows: [{ x: { k: 1 } }, { x: 2 }, { x: true }, { x: 'ok' }] }
    const result = verifyTable(table, [{ rule: 'regex', column: 'x', pattern: '.' }], { evidenceRowLimit: 4, now: () => NOW })
    expect(result.passed).toBe(true)
  })

  it('rejects unsupported cross-column ops, empty unique columns, and unsafe regexes', () => {
    expect(() => run('a\n1\n', [{ rule: 'cross-column', left: 'a', op: 'gt', value: 1 } as unknown as VerifyRule])).toThrowError(/unsupported op/)
    expect(() => run('a\n1\n', [{ rule: 'unique', columns: [] }])).toThrowError(/requires at least one column/)
    expect(() => run('a\nfoo\n', [{ rule: 'regex', column: 'a', pattern: '(a+)+$' }])).toThrowError(/nested quantifier/)
  })

  it('evaluates the new gate metrics and rejects comparator/tolerance misuse', () => {
    const results = runExpectations('a,b\n1,x\n1,x\n2,y\n', [
      { metric: 'columnCount', expected: 3, comparator: '<' },
      { metric: 'missingRate', column: 'a', expected: 0.5, comparator: '<' },
      { metric: 'duplicateRate', expected: 0.2, comparator: '>' },
      { metric: 'distinctCount', column: 'a', expected: 1, comparator: '>' },
    ])
    expect(results.map((entry) => entry.passed)).toEqual([true, true, true, true])
    expect(() => runExpectations('a\n1\n', [{ metric: 'rowCount', expected: 1, comparator: '!=' as never }])).toThrowError(/unsupported comparator/)
    expect(() => runExpectations('a\n1\n', [{ metric: 'rowCount', expected: 1, comparator: '<=', tolerance: 0.1 }])).toThrowError(/tolerance applies only/)
    expect(() => runExpectations('a\n1\n', [{ metric: 'schemaConformance', expected: 1 }])).toThrowError(/requires a schema/)
    expect(() => runExpectations('a\n1\n', [{ metric: 'rowCount', expected: 1, tolerance: -1 }])).toThrowError(/tolerance/)
    expect(() => runExpectations('a\n1\n', [{ metric: 'rowCount', expected: 1, tolerance: Number.NaN }])).toThrowError(/tolerance/)
  })

  it('shows the overflow note when failing rows exceed the evidence cap', () => {
    const result = verifyTable(parseDelimited('a,b\nx,\ny,\nz,\n', ',', config), [{ rule: 'not-null', column: 'b' }], {
      evidenceRowLimit: 0,
      now: () => NOW,
    })
    expect(renderVerifyText({ dataset: 't.csv', ...result })).toContain('more failing row(s)')
  })
})

describe('Round 2 freshness calendar boundary', () => {
  it('treats a date exactly N calendar days ago as fresh even when now is midday', () => {
    const result = verifyTable(parseDelimited('d\n2026-08-14\n', ',', config), [{ rule: 'freshness', column: 'd', maxAgeDays: 1 }], { evidenceRowLimit: config.evidenceRowLimit, now: () => Date.UTC(2026, 7, 15, 12) })
    expect(result.passed).toBe(true)
  })
})
