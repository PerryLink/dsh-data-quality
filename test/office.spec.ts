/**
 * Optional OfficeKit bridge tests: direct non-Office calls, the missing-kit
 * error, conversion-failure hints, and CSV conversion source metadata.
 * @module dsh-data-quality/test/office
 */

import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { resolveConfig } from '../src/config.ts'
import { loadOfficeTable } from '../src/office.ts'

const config = resolveConfig()
const roots: string[] = []

afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true })
})

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'dq-office-unit-'))
  roots.push(dir)
  return dir
}

function ctxWithKit(kit: unknown): Context {
  return { get: (name: string) => (name === 'officeKit' ? kit : undefined) } as unknown as Context
}

async function workbook(): Promise<{ dir: string; file: string }> {
  const dir = await tempDir()
  const file = path.join(dir, 'book.xlsx')
  await writeFile(file, 'dummy-workbook')
  return { dir, file }
}

describe('loadOfficeTable', () => {
  it('rejects non-Office paths and a missing/malformed kit', async () => {
    const { file } = await workbook()
    await expect(loadOfficeTable(ctxWithKit(undefined), path.join(path.dirname(file), 'x.csv'), config, undefined))
      .rejects.toMatchObject({ code: 'OFFICE_UNAVAILABLE', message: expect.stringContaining('not an Office dataset') })
    await expect(loadOfficeTable(ctxWithKit(undefined), file, config, undefined))
      .rejects.toMatchObject({ code: 'OFFICE_UNAVAILABLE', message: expect.stringContaining('ctx.officeKit') })
    await expect(loadOfficeTable(ctxWithKit({}), file, config, undefined))
      .rejects.toMatchObject({ code: 'OFFICE_UNAVAILABLE' })
  })

  it('surfaces conversion failures with and without the sheet hint', async () => {
    const { file } = await workbook()
    const kit = { convertTo: async () => { throw new Error('engine said no') } }
    await expect(loadOfficeTable(ctxWithKit(kit), file, config, undefined))
      .rejects.toMatchObject({ code: 'OFFICE_CONVERSION_FAILED', message: expect.stringContaining('multiple sheets') })
    await expect(loadOfficeTable(ctxWithKit(kit), file, config, undefined, { sheet: 'Data' }))
      .rejects.toMatchObject({ code: 'OFFICE_CONVERSION_FAILED', message: expect.not.stringContaining('multiple sheets') })
    const stringThrower = { convertTo: async () => { throw 'plain failure' } }
    await expect(loadOfficeTable(ctxWithKit(stringThrower), file, config, undefined, { sheet: 'Data' }))
      .rejects.toMatchObject({ code: 'OFFICE_CONVERSION_FAILED', message: expect.stringContaining('plain failure') })
  })

  it('returns CSV source identity and forwards optional sheet/output-owner metadata', async () => {
    const { dir, file } = await workbook()
    const calls: Array<{ sheet?: string; owner: string; name: string }> = []
    const kit = {
      convertTo: async (request: { sheet?: string; output: { owner: string; name: string } }) => {
        calls.push({
          ...(request.sheet === undefined ? {} : { sheet: request.sheet }),
          owner: request.output.owner,
          name: request.output.name,
        })
        const out = path.join(dir, `converted-${calls.length}.csv`)
        await writeFile(out, 'a\n1\n')
        return { path: out, bytes: 4 }
      },
    }
    const plain = await loadOfficeTable(ctxWithKit(kit), file, config, undefined)
    expect(plain.rows).toEqual([{ a: '1' }])
    expect(plain.source.conversion).toMatchObject({ format: 'csv', label: 'xlsx->csv' })
    expect(plain.source.conversion?.sheet).toBeUndefined()
    const withSheet = await loadOfficeTable(ctxWithKit(kit), file, config, undefined, { sheet: 'A/B C', owner: 'owner-1' })
    expect(withSheet.source.conversion?.sheet).toBe('A/B C')
    expect(calls).toHaveLength(2)
    expect(calls[0]).toMatchObject({ owner: 'data-quality' })
    expect(calls[1]).toMatchObject({ owner: 'owner-1', sheet: 'A/B C' })
    expect(calls[1]?.name).toContain('A_B_C')
  })
})
