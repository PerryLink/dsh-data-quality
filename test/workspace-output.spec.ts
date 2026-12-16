/**
 * Atomic workspace writer tests: local fallback, ifExists policy, sandbox
 * policy, fs-provider errors, and abort handling.
 * @module dsh-data-quality/test/workspace-output
 */

import { afterEach, describe, expect, it } from 'vitest'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { writeWorkspaceFile } from '../src/workspace-output.ts'
import { DataQualityError } from '../src/errors.ts'
import { DatasetError } from '../src/dataset.ts'

const roots: string[] = []

afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true })
})

async function root(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'dq-out-'))
  roots.push(directory)
  return directory
}

interface ContextHooks {
  readonly waterfall?: (name: string, target: unknown, actor: unknown, next: () => unknown) => unknown
  readonly emit?: (...args: unknown[]) => void
}

function contextOf(services: Record<string, unknown> = {}, hooks: ContextHooks = {}): Context {
  return {
    get: (name: string) => services[name],
    emit: (...args: unknown[]) => { hooks.emit?.(...args) },
    waterfall: async (name: string, target: unknown, actor: unknown, next: () => unknown) =>
      (hooks.waterfall === undefined ? next() : hooks.waterfall(name, target, actor, next)),
  } as unknown as Context
}

describe('writeWorkspaceFile', () => {
  it('writes atomically without ctx.fs and honors ifExists', async () => {
    const workspace = await root()
    const target = path.join(workspace, 'nested', 'out.csv')
    const ctx = contextOf()
    const first = await writeWorkspaceFile(ctx, { workspace, absolutePath: target, text: 'a\n1\n' })
    expect(first.replaced).toBe(false)
    expect(first.sha256).toBe(createHash('sha256').update('a\n1\n').digest('hex'))
    expect(await readFile(target, 'utf8')).toBe('a\n1\n')
    await expect(writeWorkspaceFile(ctx, { workspace, absolutePath: target, text: 'b\n', ifExists: 'fail' }))
      .rejects.toMatchObject({ code: 'OUTPUT_CONFLICT', name: 'DataQualityError' })
    const second = await writeWorkspaceFile(ctx, { workspace, absolutePath: target, bytes: new Uint8Array([1, 2, 3]) })
    expect(second.replaced).toBe(true)
    expect([...await readFile(target)]).toEqual([1, 2, 3])
  })

  it('rejects an aborted signal and a read-only sandbox policy', async () => {
    const workspace = await root()
    const target = path.join(workspace, 'out.csv')
    const controller = new AbortController()
    controller.abort(new Error('stop'))
    await expect(writeWorkspaceFile(contextOf(), { workspace, absolutePath: target, text: 'x', signal: controller.signal }))
      .rejects.toThrowError(/stop/)
    const policyCtx = contextOf({ sandboxPolicy: { resolve: () => ({ mode: 'read-only' }) } })
    await expect(writeWorkspaceFile(policyCtx, { workspace, absolutePath: target, text: 'x' }))
      .rejects.toMatchObject({ code: 'SANDBOX_DENIED' })
  })

  it('fails when a confining filesystem has no sandbox policy', async () => {
    const fsService = { sandboxMode: 'read-only' }
    await expect(writeWorkspaceFile(contextOf({ fs: fsService }), {
      workspace: '/ws', absolutePath: '/ws/out.csv', text: 'x',
    })).rejects.toBeInstanceOf(DataQualityError)
  })

  it('rejects a target outside the fs provider workspace', async () => {
    const fsService = {
      sandboxMode: undefined,
      resolve: async (value: string) => ({ targetKey: value, displayPath: value }),
      stat: async () => undefined,
      contains: () => false,
      writeText: async () => { throw new Error('must not write') },
    }
    await expect(writeWorkspaceFile(contextOf({ fs: fsService }), {
      workspace: '/ws', absolutePath: '/outside/out.csv', text: 'x',
    })).rejects.toBeInstanceOf(DatasetError)
  })

  it('maps an fs provider sandbox denial to a stable error code', async () => {
    const workspace = await root()
    const target = path.join(workspace, 'out.csv')
    const fsService = {
      sandboxMode: undefined,
      resolve: async (value: string) => ({ targetKey: value, displayPath: value }),
      stat: async () => undefined,
      contains: () => true,
      writeText: async () => {
        const error = new Error('denied') as Error & { code: string }
        error.code = 'FS_SANDBOX_DENIED'
        throw error
      },
    }
    const ctx = contextOf({ fs: fsService, sandboxPolicy: { resolve: () => ({ mode: 'workspace-write' }) } })
    await expect(writeWorkspaceFile(ctx, { workspace, absolutePath: target, text: 'x' }))
      .rejects.toMatchObject({ code: 'SANDBOX_DENIED' })
  })

  it('dispatches fs/write-intent and emits fs/observed for provider writes', async () => {
    const workspace = await root()
    const target = path.join(workspace, 'out.csv')
    const guard = { createIfAbsent: true }
    const actor = { agent: 'test' }
    const intents: Array<{ name: string; target: unknown; actor: unknown }> = []
    const observed: unknown[][] = []
    let passedGuard: unknown
    const fsService = {
      sandboxMode: undefined,
      resolve: async (value: string) => ({ targetKey: value, displayPath: value }),
      stat: async () => undefined,
      contains: () => true,
      writeText: async (_target: unknown, _content: string, expected: unknown) => {
        passedGuard = expected
        return { version: 'test-version' }
      },
    }
    const ctx = contextOf(
      { fs: fsService, sandboxPolicy: { resolve: () => ({ mode: 'workspace-write' }) } },
      {
        waterfall: (name, intentTarget, intentActor) => {
          intents.push({ name, target: intentTarget, actor: intentActor })
          return guard
        },
        emit: (...args) => { observed.push(args) },
      },
    )
    await writeWorkspaceFile(ctx, { workspace, absolutePath: target, text: 'x', actor })
    expect(intents).toHaveLength(1)
    expect(intents[0]).toMatchObject({ name: 'fs/write-intent', actor })
    expect(passedGuard).toBe(guard)
    expect(observed[0]?.[0]).toBe('fs/observed')
    expect(observed[0]?.[3]).toBe(actor)
  })

  it('cleans the temporary file when the fallback rename fails', async () => {
    const workspace = await root()
    const target = path.join(workspace, 'existing-dir')
    await mkdir(target)
    await expect(writeWorkspaceFile(contextOf(), { workspace, absolutePath: target, text: 'x' })).rejects.toThrow()
    expect(await readdir(workspace)).toEqual(['existing-dir'])
  })
})
