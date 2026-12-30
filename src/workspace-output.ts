/**
 * Atomic, sandbox-aware workspace file output. When the optional `ctx.fs`
 * service is mounted the write goes through its provider with the session's
 * resolved sandbox policy and emits an `fs/observed` presence record; without
 * it the same operation falls back to a temp-file + rename on the local
 * filesystem. The plugin remains local-only; parent directories are created
 * with local `mkdir` because the FileSystem seam has no mkdir operation.
 * @module dsh-data-quality/workspace-output
 */

import { createHash, randomUUID } from 'node:crypto'
import { mkdir, open, rename, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { Session } from '@deepseek-ai/dsh-session'
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-sandbox-policy'
import { DatasetError } from './dataset.ts'
import { DataQualityError } from './errors.ts'

/** One output request. */
export interface WorkspaceWriteRequest {
  /** Absolute workspace root (also used for the optional fs containment check). */
  readonly workspace: string
  /** Already-resolved absolute destination inside the workspace. */
  readonly absolutePath: string
  /** UTF-8 text for a text write; ignored when `bytes` is given. */
  readonly text?: string | undefined
  /** Exact bytes for a binary write (e.g. gzip output). */
  readonly bytes?: Uint8Array | undefined
  /** Existing-target policy; defaults to overwrite. */
  readonly ifExists?: 'overwrite' | 'fail' | undefined
  /** Calling session, used to resolve its sandbox policy. */
  readonly session?: Session | undefined
  /** Opaque tool-execution actor for fs observation attribution. */
  readonly actor?: object | undefined
  /** Caller cancellation. */
  readonly signal?: AbortSignal | undefined
}

/** The outcome of one workspace write. */
export interface WorkspaceWriteResult {
  readonly absolutePath: string
  readonly replaced: boolean
  readonly bytes: Uint8Array
  readonly sha256: string
}

/** Whether a thrown error is an fs sandbox denial we surface with a stable code. */
function isSandboxDenial(error: unknown): boolean {
  return typeof error === 'object' && error !== null &&
    ((error as { code?: unknown }).code === 'FS_SANDBOX_DENIED' || (error as { code?: unknown }).code === 'SANDBOX_DENIED')
}

/** Cached resolved DSH >= 0.4.1-alpha.1 result (only cached on verified version, never on lookup failure). */
let cachedUsesWriteOptions: boolean | undefined

function parseSemver(version: string): { major: number; minor: number; patch: number; pre: readonly (number | string)[] } | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(version.trim())
  if (m === null) return null
  const pre = m[4] === undefined
    ? []
    : m[4].split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p))
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre }
}

/** Strict SemVer comparison: true iff `version >= 0.4.1-alpha.1` (distinguishes `0.4.1-alpha.0 < 0.4.1-alpha.1 < 0.4.1`). */
function isAtLeast041Alpha1(version: string): boolean {
  const v = parseSemver(version)
  if (v === null) return false
  if (v.major !== 0) return v.major > 0
  if (v.minor !== 4) return v.minor > 4
  if (v.patch !== 1) return v.patch > 1
  if (v.pre.length === 0) return true
  const floor: readonly (number | string)[] = ['alpha', 1]
  const len = Math.max(v.pre.length, floor.length)
  for (let i = 0; i < len; i++) {
    if (i >= v.pre.length) return false
    if (i >= floor.length) return true
    const a = v.pre[i]!
    const b = floor[i]!
    if (a === b) continue
    if (typeof a === 'number' && typeof b === 'number') return a > b
    if (typeof a === 'number') return false
    if (typeof b === 'number') return true
    return a > b
  }
  return true
}

function readProfileRuntimeVersion(ctx?: Context): string | undefined {
  const profile = (ctx as { get?: (k: string) => unknown } | undefined)?.get?.('profileContext') as
    | { runtimeVersion?: unknown; dshVersion?: unknown; version?: unknown }
    | undefined
  for (const candidate of [profile?.runtimeVersion, profile?.dshVersion, profile?.version]) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) return candidate
  }
  return undefined
}

async function hostUsesFsWriteOptions(ctx?: Context): Promise<boolean> {
  const envVersion = process.env.DSH_RUNTIME_VERSION
  if (typeof envVersion === 'string' && envVersion.trim().length > 0) {
    return isAtLeast041Alpha1(envVersion)
  }
  const profileVer = readProfileRuntimeVersion(ctx)
  if (profileVer !== undefined) {
    return isAtLeast041Alpha1(profileVer)
  }
  if (cachedUsesWriteOptions !== undefined) return cachedUsesWriteOptions
  try {
    const bootSpec = '@deepseek-ai/dsh-app-boot'
    const mod = (await import(bootSpec)) as { getDshRuntimeVersion?: () => string | undefined }
    const ver = typeof mod.getDshRuntimeVersion === 'function' ? mod.getDshRuntimeVersion() : undefined
    if (typeof ver === 'string' && ver.trim().length > 0) {
      cachedUsesWriteOptions = isAtLeast041Alpha1(ver)
      return cachedUsesWriteOptions
    }
  } catch {
    // Do not poison cache with false under pnpm strict isolation.
  }
  return false
}

/**
 * Write one file atomically inside a workspace.
 * @param ctx - plugin context (optional fs/sandbox-policy lookups).
 * @param request - path, content, session, and conflict policy.
 * @returns the written bytes, hash, and whether an existing file was replaced.
 * @throws {DataQualityError} for a sandbox denial or an existing target under `ifExists: 'fail'`.
 */
export async function writeWorkspaceFile(ctx: Context, request: WorkspaceWriteRequest): Promise<WorkspaceWriteResult> {
  request.signal?.throwIfAborted()
  const payload = request.bytes ?? new TextEncoder().encode(request.text ?? '')
  const sha256 = createHash('sha256').update(payload).digest('hex')
  const fsService = ctx.get('fs')
  const policyService = ctx.get('sandboxPolicy')
  const policy = policyService?.resolve(request.session === undefined ? {} : { session: request.session })
  if (policy?.mode === 'read-only') {
    throw new DataQualityError(
      'SANDBOX_DENIED',
      `session file policy is read-only; refusing to write ${JSON.stringify(request.absolutePath)}`,
    )
  }
  if (fsService !== undefined && fsService.sandboxMode !== undefined && policyService === undefined) {
    throw new DataQualityError('SANDBOX_DENIED', 'the filesystem confines writes but ctx.sandboxPolicy is unavailable')
  }

  let exists = false
  const existing = fsService === undefined
    ? await stat(request.absolutePath).catch(() => undefined)
    : await (async () => {
        const target = await fsService.resolve(request.absolutePath, {
          cwd: request.workspace,
          ...(request.signal === undefined ? {} : { signal: request.signal }),
        })
        return fsService.stat(target, request.signal)
      })()
  if (existing !== undefined) {
    exists = true
    if (request.ifExists === 'fail') {
      throw new DataQualityError('OUTPUT_CONFLICT', `output path already exists: ${JSON.stringify(request.absolutePath)} (pass ifExists: "overwrite" to replace it)`)
    }
  }

  if (fsService !== undefined) {
    const resolveOptions = request.signal === undefined ? {} : { signal: request.signal }
    const workspaceTarget = await fsService.resolve(request.workspace, resolveOptions)
    const target = await fsService.resolve(request.absolutePath, { cwd: request.workspace, ...resolveOptions })
    if (!fsService.contains(workspaceTarget, target)) {
      throw new DatasetError('path-escape', `output path ${JSON.stringify(request.absolutePath)} resolves outside the workspace`)
    }
    // Let the host's fs policy (read-before-write, create-only, sandbox gates)
    // decide the write; the bare provider passes through an undefined guard.
    const writeIntent = await ctx.waterfall('fs/write-intent', target, request.actor, () => undefined)
    await mkdir(path.dirname(request.absolutePath), { recursive: true })
    try {
      const usesWriteOptions = await hostUsesFsWriteOptions(ctx)
      const writeArg = (
        usesWriteOptions
          ? { createMode: 0o644, ...(writeIntent === undefined ? {} : { expected: writeIntent }) }
          : writeIntent
      ) as unknown as Parameters<typeof fsService.writeText>[2]
      const outcome = request.bytes === undefined
        ? await fsService.writeText(target, request.text ?? '', writeArg, request.signal, policy)
        : await fsService.writeBytes(target, request.bytes, writeArg as unknown as Parameters<typeof fsService.writeBytes>[2], request.signal, policy)
      ctx.emit('fs/observed', target, { kind: 'present', version: outcome.version }, request.actor)
    } catch (error) {
      if (isSandboxDenial(error)) {
        throw new DataQualityError('SANDBOX_DENIED', `session file policy denied writing ${JSON.stringify(request.absolutePath)}: ${error instanceof Error ? error.message : String(error)}`, { cause: error })
      }
      throw error
    }
  } else {
    const directory = path.dirname(request.absolutePath)
    await mkdir(directory, { recursive: true })
    const temporary = path.join(directory, `.${path.basename(request.absolutePath)}.tmp-${process.pid}-${randomUUID()}`)
    try {
      const handle = await open(temporary, 'wx')
      try {
        await handle.writeFile(payload)
      } finally {
        await handle.close()
      }
      await rename(temporary, request.absolutePath)
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => undefined)
      throw error
    }
  }
  return {
    absolutePath: request.absolutePath,
    replaced: exists,
    bytes: payload,
    sha256,
  }
}
