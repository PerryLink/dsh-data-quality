import { describe, expect, it } from 'vitest'
import {
  detectCsvDelimiter,
  parseLocaleNumber,
  resolveSqliteConstructor,
} from '../src/v2-locale-parser.ts'

describe('dsh-data-quality v2.0 locale parser & sqlite compat', () => {
  it('detects CSV delimiters including BOM-prefixed semicolon/tab/pipe files', () => {
    expect(detectCsvDelimiter('\uFEFFa;b;c\n1;2;3')).toBe(';')
    expect(detectCsvDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t')
    expect(detectCsvDelimiter('a|b|c\n1|2|3')).toBe('|')
    expect(detectCsvDelimiter('a,b,c\n1,2,3')).toBe(',')
  })

  it('parses US, EU, currency, percentage, and Chinese financial units accurately', () => {
    expect(parseLocaleNumber('$1,234.56', 'us')).toBeCloseTo(1234.56)
    expect(parseLocaleNumber('€1.234,56', 'eu')).toBeCloseTo(1234.56)
    expect(parseLocaleNumber('¥12.5亿', 'us')).toBeCloseTo(1.25e9)
    expect(parseLocaleNumber('3.5万', 'us')).toBeCloseTo(35000)
    expect(parseLocaleNumber('12.5%', 'us')).toBeCloseTo(0.125)
  })

  it('resolves Database ?? DatabaseSync with readOnly and defensive flags', () => {
    class FakeSync { constructor(public path: string, public opts?: Record<string, unknown>) {} }
    const resolved = resolveSqliteConstructor({ DatabaseSync: FakeSync })
    expect(resolved.Ctor).toBe(FakeSync)
    expect(resolved.readOnlyOptions).toEqual({ readOnly: true, defensive: true })
  })
})
