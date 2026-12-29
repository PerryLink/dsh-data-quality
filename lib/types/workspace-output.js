/**
 * Atomic, sandbox-aware workspace file output. When the optional `ctx.fs`
 * service is mounted the write goes through its provider with the session's
 * resolved sandbox policy and emits an `fs/observed` presence record; without
 * it the same operation falls back to a temp-file + rename on the local
 * filesystem. The plugin remains local-only; parent directories are created
 * with local `mkdir` because the FileSystem seam has no mkdir operation.
 * @module dsh-data-quality/workspace-output
 */
var __rewriteRelativeImportExtension = (this && this.__rewriteRelativeImportExtension) || function (path, preserveJsx) {
    if (typeof path === "string" && /^\.\.?\//.test(path)) {
        return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function (m, tsx, d, ext, cm) {
            return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : (d + ext + "." + cm.toLowerCase() + "js");
        });
    }
    return path;
};
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { DatasetError } from "./dataset.js";
import { DataQualityError } from "./errors.js";
/** Whether a thrown error is an fs sandbox denial we surface with a stable code. */
function isSandboxDenial(error) {
    return typeof error === 'object' && error !== null &&
        (error.code === 'FS_SANDBOX_DENIED' || error.code === 'SANDBOX_DENIED');
}
/** Cached detection of whether the host runs DSH >= 0.4.1-0 (requires `FsWriteOptions`). */
let cachedUsesWriteOptions;
function isAtLeast041(version) {
    const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
    if (match === null)
        return false;
    const major = Number(match[1]);
    const minor = Number(match[2]);
    const patch = Number(match[3]);
    return major > 0 || minor > 4 || (minor === 4 && patch >= 1);
}
async function hostUsesFsWriteOptions() {
    const envVersion = process.env.DSH_RUNTIME_VERSION;
    if (typeof envVersion === 'string' && envVersion.trim().length > 0) {
        return isAtLeast041(envVersion);
    }
    if (cachedUsesWriteOptions === undefined) {
        cachedUsesWriteOptions = (async () => {
            try {
                const bootSpec = '@deepseek-ai/dsh-app-boot';
                const mod = (await import(__rewriteRelativeImportExtension(bootSpec)));
                const ver = typeof mod.getDshRuntimeVersion === 'function' ? mod.getDshRuntimeVersion() : undefined;
                return typeof ver === 'string' ? isAtLeast041(ver) : false;
            }
            catch {
                return false;
            }
        })();
    }
    return cachedUsesWriteOptions;
}
/**
 * Write one file atomically inside a workspace.
 * @param ctx - plugin context (optional fs/sandbox-policy lookups).
 * @param request - path, content, session, and conflict policy.
 * @returns the written bytes, hash, and whether an existing file was replaced.
 * @throws {DataQualityError} for a sandbox denial or an existing target under `ifExists: 'fail'`.
 */
export async function writeWorkspaceFile(ctx, request) {
    request.signal?.throwIfAborted();
    const payload = request.bytes ?? new TextEncoder().encode(request.text ?? '');
    const sha256 = createHash('sha256').update(payload).digest('hex');
    const fsService = ctx.get('fs');
    const policyService = ctx.get('sandboxPolicy');
    const policy = policyService?.resolve(request.session === undefined ? {} : { session: request.session });
    if (policy?.mode === 'read-only') {
        throw new DataQualityError('SANDBOX_DENIED', `session file policy is read-only; refusing to write ${JSON.stringify(request.absolutePath)}`);
    }
    if (fsService !== undefined && fsService.sandboxMode !== undefined && policyService === undefined) {
        throw new DataQualityError('SANDBOX_DENIED', 'the filesystem confines writes but ctx.sandboxPolicy is unavailable');
    }
    let exists = false;
    const existing = fsService === undefined
        ? await stat(request.absolutePath).catch(() => undefined)
        : await (async () => {
            const target = await fsService.resolve(request.absolutePath, {
                cwd: request.workspace,
                ...(request.signal === undefined ? {} : { signal: request.signal }),
            });
            return fsService.stat(target, request.signal);
        })();
    if (existing !== undefined) {
        exists = true;
        if (request.ifExists === 'fail') {
            throw new DataQualityError('OUTPUT_CONFLICT', `output path already exists: ${JSON.stringify(request.absolutePath)} (pass ifExists: "overwrite" to replace it)`);
        }
    }
    if (fsService !== undefined) {
        const resolveOptions = request.signal === undefined ? {} : { signal: request.signal };
        const workspaceTarget = await fsService.resolve(request.workspace, resolveOptions);
        const target = await fsService.resolve(request.absolutePath, { cwd: request.workspace, ...resolveOptions });
        if (!fsService.contains(workspaceTarget, target)) {
            throw new DatasetError('path-escape', `output path ${JSON.stringify(request.absolutePath)} resolves outside the workspace`);
        }
        // Let the host's fs policy (read-before-write, create-only, sandbox gates)
        // decide the write; the bare provider passes through an undefined guard.
        const writeIntent = await ctx.waterfall('fs/write-intent', target, request.actor, () => undefined);
        await mkdir(path.dirname(request.absolutePath), { recursive: true });
        try {
            const usesWriteOptions = await hostUsesFsWriteOptions();
            const writeArg = (usesWriteOptions
                ? { createMode: 0o644, ...(writeIntent === undefined ? {} : { expected: writeIntent }) }
                : writeIntent);
            const outcome = request.bytes === undefined
                ? await fsService.writeText(target, request.text ?? '', writeArg, request.signal, policy)
                : await fsService.writeBytes(target, request.bytes, writeArg, request.signal, policy);
            ctx.emit('fs/observed', target, { kind: 'present', version: outcome.version }, request.actor);
        }
        catch (error) {
            if (isSandboxDenial(error)) {
                throw new DataQualityError('SANDBOX_DENIED', `session file policy denied writing ${JSON.stringify(request.absolutePath)}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
            }
            throw error;
        }
    }
    else {
        const directory = path.dirname(request.absolutePath);
        await mkdir(directory, { recursive: true });
        const temporary = path.join(directory, `.${path.basename(request.absolutePath)}.tmp-${process.pid}-${randomUUID()}`);
        try {
            const handle = await open(temporary, 'wx');
            try {
                await handle.writeFile(payload);
            }
            finally {
                await handle.close();
            }
            await rename(temporary, request.absolutePath);
        }
        catch (error) {
            await rm(temporary, { force: true }).catch(() => undefined);
            throw error;
        }
    }
    return {
        absolutePath: request.absolutePath,
        replaced: exists,
        bytes: payload,
        sha256,
    };
}
//# sourceMappingURL=workspace-output.js.map