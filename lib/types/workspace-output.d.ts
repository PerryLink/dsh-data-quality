/**
 * Atomic, sandbox-aware workspace file output. When the optional `ctx.fs`
 * service is mounted the write goes through its provider with the session's
 * resolved sandbox policy and emits an `fs/observed` presence record; without
 * it the same operation falls back to a temp-file + rename on the local
 * filesystem. The plugin remains local-only; parent directories are created
 * with local `mkdir` because the FileSystem seam has no mkdir operation.
 * @module dsh-data-quality/workspace-output
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Session } from '@deepseek-ai/dsh-session';
/** One output request. */
export interface WorkspaceWriteRequest {
    /** Absolute workspace root (also used for the optional fs containment check). */
    readonly workspace: string;
    /** Already-resolved absolute destination inside the workspace. */
    readonly absolutePath: string;
    /** UTF-8 text for a text write; ignored when `bytes` is given. */
    readonly text?: string | undefined;
    /** Exact bytes for a binary write (e.g. gzip output). */
    readonly bytes?: Uint8Array | undefined;
    /** Existing-target policy; defaults to overwrite. */
    readonly ifExists?: 'overwrite' | 'fail' | undefined;
    /** Calling session, used to resolve its sandbox policy. */
    readonly session?: Session | undefined;
    /** Opaque tool-execution actor for fs observation attribution. */
    readonly actor?: object | undefined;
    /** Caller cancellation. */
    readonly signal?: AbortSignal | undefined;
}
/** The outcome of one workspace write. */
export interface WorkspaceWriteResult {
    readonly absolutePath: string;
    readonly replaced: boolean;
    readonly bytes: Uint8Array;
    readonly sha256: string;
}
/**
 * Write one file atomically inside a workspace.
 * @param ctx - plugin context (optional fs/sandbox-policy lookups).
 * @param request - path, content, session, and conflict policy.
 * @returns the written bytes, hash, and whether an existing file was replaced.
 * @throws {DataQualityError} for a sandbox denial or an existing target under `ifExists: 'fail'`.
 */
export declare function writeWorkspaceFile(ctx: Context, request: WorkspaceWriteRequest): Promise<WorkspaceWriteResult>;
//# sourceMappingURL=workspace-output.d.ts.map