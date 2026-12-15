/**
 * Dataset-layer tests: path confinement, size/row guards, the CSV/TSV/JSON/
 * JSONL parsers, deterministic sampling, and the scalar parsers.
 * @module dsh-data-quality/test/dataset.spec
 */

import { describe, expect, it } from 'vitest'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { resolveConfig } from '../src/config.ts'
import {
  DatasetError,
  dateFormatOf,
  detectEncoding,
  isMissing,
  loadTable,
  parseBoolean,
  parseDate,
  parseDateCell,
  parseDelimited,
  parseJsonTable,
  parseNumeric,
  resolveWorkspacePath,
  resolveWorkspacePathReal,
  sampleRows,
} from '../src/dataset.ts'

const config = resolveConfig()

describe('resolveWorkspacePath', () => {
  const root = path.resolve('/workspace')

  it('resolves a relative path inside the root', () => {
    expect(resolveWorkspacePath(root, 'data/x.csv', config)).toBe(path.join(root, 'data', 'x.csv'))
  })

  it('accepts an absolute path inside the root', () => {
    expect(resolveWorkspacePath(root, path.join(root, 'x.csv'), config)).toBe(path.join(root, 'x.csv'))
  })

  it('rejects parent-directory escapes', () => {
    expect(() => resolveWorkspacePath(root, '../outside.csv', config)).toThrowError(DatasetError)
    expect(() => resolveWorkspacePath(root, '../outside.csv', config)).toThrowError(/outside the workspace/)
    expect(() => resolveWorkspacePath(root, 'a/../../outside.csv', config)).toThrowError(/outside the workspace/)
  })

  it('rejects an absolute path outside the root', () => {
    expect(() => resolveWorkspacePath(root, path.resolve('/elsewhere/x.csv'), config)).toThrowError(/outside the workspace/)
  })

  it('rejects disallowed extensions', () => {
    expect(() => resolveWorkspacePath(root, 'x.exe', config)).toThrowError(/extension/)
  })

  it('rejects an empty path', () => {
    expect(() => resolveWorkspacePath(root, '  ', config)).toThrowError(/must not be empty/)
  })
})

describe('resolveWorkspacePathReal', () => {
  it('rejects a symlinked dataset that escapes the workspace', async (ctx) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-symlink-'))
    try {
      const root = path.join(dir, 'root')
      await mkdir(root)
      const outside = path.join(dir, 'outside.csv')
      await writeFile(outside, 'name\nsecret\n')
      try {
        await symlink(outside, path.join(root, 'leak.csv'))
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code
        if (code === 'EPERM' || code === 'EACCES' || code === 'ENOSYS') {
          ctx.skip('symlink creation is not permitted on this platform')
        }
        throw error
      }
      await expect(resolveWorkspacePathReal(root, 'leak.csv', config)).rejects.toThrowError(/through a symbolic link/)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects an output path whose directory symlink escapes the workspace', async (ctx) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-symlink-'))
    try {
      const root = path.join(dir, 'root')
      const outside = path.join(dir, 'outside')
      await mkdir(root)
      await mkdir(outside)
      try {
        await symlink(outside, path.join(root, 'out'), 'dir')
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code
        if (code === 'EPERM' || code === 'EACCES' || code === 'ENOSYS') {
          ctx.skip('symlink creation is not permitted on this platform')
        }
        throw error
      }
      await expect(resolveWorkspacePathReal(root, 'out/report.csv', config)).rejects.toThrowError(/through a symbolic link/)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('allows a symlink that stays inside the workspace', async (ctx) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-symlink-'))
    try {
      const root = path.join(dir, 'root')
      await mkdir(root)
      await writeFile(path.join(root, 'real.csv'), 'a\n1\n')
      try {
        await symlink(path.join(root, 'real.csv'), path.join(root, 'alias.csv'))
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code
        if (code === 'EPERM' || code === 'EACCES' || code === 'ENOSYS') {
          ctx.skip('symlink creation is not permitted on this platform')
        }
        throw error
      }
      await expect(resolveWorkspacePathReal(root, 'alias.csv', config)).resolves.toContain('real.csv')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('parseDelimited', () => {
  it('parses quoted fields, escaped quotes, and CRLF', () => {
    const table = parseDelimited('a,b\r\n"x, y","say ""hi"""\r\n1,2\r\n', ',', config)
    expect(table.columns).toEqual(['a', 'b'])
    expect(table.rows).toEqual([
      { a: 'x, y', b: 'say "hi"' },
      { a: '1', b: '2' },
    ])
  })

  it('maps empty fields to null and skips blank lines', () => {
    const table = parseDelimited('a,b\n\n1,\n,2\n', ',', config)
    expect(table.rows).toEqual([
      { a: '1', b: null },
      { a: null, b: '2' },
    ])
  })

  it('fails loud on rows longer than the header', () => {
    expect(() => parseDelimited('a,b\n1,2,3\n', ',', config)).toThrowError(/row 2 has 3 fields/)
  })

  it('fails loud on duplicate header names', () => {
    expect(() => parseDelimited('a,a\n1,2\n', ',', config)).toThrowError(/duplicate column/)
  })

  it('fails loud on an unterminated quoted field', () => {
    expect(() => parseDelimited('a,b\n"oops,2\n', ',', config)).toThrowError(/unterminated quoted field/)
  })

  it('enforces the row cap while parsing', () => {
    const tight = resolveConfig({ maxRows: 2 })
    expect(() => parseDelimited('a\n1\n2\n3\n', ',', tight)).toThrowError(/row cap/)
  })
})

describe('parseJsonTable', () => {
  it('parses an array of objects and unions the keys', () => {
    const table = parseJsonTable('[{"a":1},{"b":"x"}]', '.json', config)
    expect(table.columns).toEqual(['a', 'b'])
    expect(table.rows).toEqual([
      { a: 1, b: null },
      { a: null, b: 'x' },
    ])
  })

  it('parses JSONL lines', () => {
    const table = parseJsonTable('{"a":1}\n{"a":2}\n', '.jsonl', config)
    expect(table.rows).toEqual([{ a: 1 }, { a: 2 }])
  })

  it('rejects non-tabular JSON loudly', () => {
    expect(() => parseJsonTable('[1,2,3]', '.json', config)).toThrowError(/not a flat object/)
  })

  it('rejects malformed JSON with the parser message', () => {
    expect(() => parseJsonTable('{oops', '.json', config)).toThrowError(/invalid JSON/)
  })

  it('names the offending JSONL line', () => {
    expect(() => parseJsonTable('{"a":1}\n{bad}\n', '.jsonl', config)).toThrowError(/line 2/)
  })
})

describe('loadTable guards', () => {
  it('rejects files above the size cap', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-dataset-'))
    try {
      const file = path.join(dir, 'big.csv')
      await writeFile(file, `a\n${'1\n'.repeat(200)}`)
      const tight = resolveConfig({ maxFileSizeMB: 1e-9 })
      await expect(loadTable(file, tight)).rejects.toThrowError(/above the .* cap/)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects missing files as not-found', async () => {
    await expect(loadTable(path.join(tmpdir(), 'dq-no-such-file.csv'), config)).rejects.toThrowError(/not found/)
  })

  it('loadTable reports encoding (BOM stripped + UTF-8 validity)', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-dataset-'))
    try {
      const file = path.join(dir, 'bom.csv')
      await writeFile(file, '\uFEFFa,b\n1,2\n', 'utf8')
      const table = await loadTable(file, config)
      expect(table.encoding).toEqual({ bom: 'utf-8', validUtf8: true, sourceEncoding: 'utf-8' })
      expect(table.columns).toEqual(['a', 'b'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('transcodes a GBK dataset to UTF-8 and records the source encoding', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-dataset-'))
    try {
      const file = path.join(dir, 'gbk.csv')
      // "姓名\n张三\n李四\n" encoded as GBK.
      await writeFile(file, Buffer.from([
        0xd0, 0xd5, 0xc3, 0xfb, 0x0a,
        0xd5, 0xc5, 0xc8, 0xfd, 0x0a,
        0xc0, 0xee, 0xcb, 0xc4, 0x0a,
      ]))
      const table = await loadTable(file, config)
      expect(table.columns).toEqual(['姓名'])
      expect(table.rows).toEqual([{ 姓名: '张三' }, { 姓名: '李四' }])
      expect(table.encoding).toEqual({ bom: null, validUtf8: false, sourceEncoding: 'gbk' })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects bytes that are neither UTF-8 nor GBK instead of writing U+FFFD', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dq-dataset-'))
    try {
      const file = path.join(dir, 'binary.csv')
      await writeFile(file, Buffer.from([0xff, 0xfe, 0x00, 0x00]))
      await expect(loadTable(file, config)).rejects.toMatchObject({ code: 'encoding' })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('detectEncoding', () => {
  it('classifies UTF-8, BOM-prefixed UTF-8, and GBK bytes', () => {
    expect(detectEncoding(new TextEncoder().encode('a,b\n1,2\n'))).toEqual({ bom: null, validUtf8: true, sourceEncoding: 'utf-8' })
    const bom = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('a,b\n1,2\n')])
    expect(detectEncoding(bom)).toEqual({ bom: 'utf-8', validUtf8: true, sourceEncoding: 'utf-8' })
    expect(detectEncoding(new Uint8Array([0xd0, 0xd5, 0xc3, 0xfb]))).toEqual({ bom: null, validUtf8: false, sourceEncoding: 'gbk' })
  })

  it('rejects bytes that decode as neither UTF-8 nor GBK', () => {
    expect(() => detectEncoding(new Uint8Array([0xff, 0xfe, 0x00, 0x00]))).toThrowError(/neither valid UTF-8 nor valid GBK/)
  })
})

describe('sampleRows', () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({ id: i }))

  it('is deterministic and systematic', () => {
    const first = sampleRows(rows, 3)
    const second = sampleRows(rows, 3)
    expect(first).toEqual(second)
    expect(first.map((row) => row.id)).toEqual([0, 4, 8])
  })

  it('returns the identity when the sample covers the table', () => {
    expect(sampleRows(rows, 10)).toHaveLength(10)
    expect(sampleRows(rows, 99)).toHaveLength(10)
  })

  it('rejects non-positive sample sizes', () => {
    expect(() => sampleRows(rows, 0)).toThrowError(/positive integer/)
  })
})

describe('scalar parsers', () => {
  it('isMissing covers null, undefined, and whitespace strings', () => {
    expect(isMissing(null)).toBe(true)
    expect(isMissing(undefined)).toBe(true)
    expect(isMissing('   ')).toBe(true)
    expect(isMissing('0')).toBe(false)
    expect(isMissing(0)).toBe(false)
  })

  it('parseNumeric is strict', () => {
    expect(parseNumeric('1.5e3')).toBe(1500)
    expect(parseNumeric(' -2.5 ')).toBe(-2.5)
    expect(parseNumeric('1,234')).toBeUndefined()
    expect(parseNumeric('5万')).toBeUndefined()
    expect(parseNumeric('abc')).toBeUndefined()
    expect(parseNumeric(Number.NaN)).toBeUndefined()
  })

  it('parseDate accepts ISO-like dates and rejects calendar garbage', () => {
    expect(parseDate('2026-08-01')).toBe(Date.UTC(2026, 7, 1))
    expect(parseDate('2026/8/2')).toBe(Date.UTC(2026, 7, 2))
    expect(parseDate('2026-08-01T10:30:00Z')).toBe(Date.UTC(2026, 7, 1, 10, 30))
    expect(parseDate('2026-08-01T10:30:00+08:00')).toBe(Date.UTC(2026, 7, 1, 2, 30))
    expect(parseDate('2026-08-01T10:30:00-05:30')).toBe(Date.UTC(2026, 7, 1, 16, 0))
    expect(parseDate('2026-13-01')).toBeUndefined()
    expect(parseDate('2026-02-30')).toBeUndefined()
    expect(parseDate('not-a-date')).toBeUndefined()
  })

  it('parseBoolean accepts the common spellings', () => {
    expect(parseBoolean('YES')).toBe(true)
    expect(parseBoolean('0')).toBe(false)
    expect(parseBoolean(true)).toBe(true)
    expect(parseBoolean('maybe')).toBeUndefined()
  })

  it('parseDateCell reports the source format label', () => {
    expect(parseDateCell('2026-08-01')).toEqual({ epoch: Date.UTC(2026, 7, 1), format: 'iso-date' })
    expect(parseDateCell('2026/8/2')).toEqual({ epoch: Date.UTC(2026, 7, 2), format: 'slash-date' })
    expect(parseDateCell('2026-08-01T10:30:00Z')?.format).toBe('datetime')
    expect(dateFormatOf('2026-08-01')).toBe('iso-date')
    expect(dateFormatOf('2026/8/2')).toBe('slash-date')
    expect(dateFormatOf('nope')).toBeUndefined()
  })
})

describe('Round 2 delimiter/sample bounds', () => {
  it('keeps a mid-field double quote as literal text', () => {
    const table = parseDelimited('a,b\n1,12" pipe\n', ',', config)
    expect(table.rows[0]?.b).toBe('12" pipe')
  })
  it('returns exactly the requested sample size when the stride approximation is short', () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({ id: i }))
    const sample = sampleRows(rows, 6)
    expect(sample).toHaveLength(6)
    expect(new Set(sample.map((row) => row.id)).size).toBe(6)
  })
})
