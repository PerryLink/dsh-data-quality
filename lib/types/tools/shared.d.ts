/**
 * Shared helpers for the three data-quality model tools: session workspace
 * resolution and a compact cleaning-run text render. Kept presentation-only;
 * computation lives in the engines and the provider.
 * @module dsh-data-quality/tools-shared
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ToolExecution } from '@deepseek-ai/dsh-tools';
import type { CleanRunReport } from '../service.js';
/**
 * The absolute workspace root a tool call resolves dataset paths against: the
 * calling agent's current working directory (mirroring the official fs tools),
 * with the immutable session header as a fallback when the optional
 * working-directory service is absent. Non-agent calls fail loud — there is no
 * honest workspace to confine paths to.
 * @param ctx - plugin context used to look up the optional working-directory service.
 * @param exec - the tool-execution context.
 * @returns the absolute workspace root.
 */
export declare function workspaceOf(exec: ToolExecution, ctx?: Context): string;
/** Human-readable cleaning summary for the tool's Native render. */
export declare function renderCleanText(report: CleanRunReport): string;
//# sourceMappingURL=shared.d.ts.map