/**
 * Optional human-facing `/data-quality` command. Mounted through
 * `ctx.inject(['commands'], ...)`, so a profile without the command service is
 * unaffected. It works host-side against the workspace and never creates a
 * model message: list/latest reports, show a summary, export offline HTML, or
 * compare two profile reports.
 * @module dsh-data-quality/commands
 */
import type { Context } from '@deepseek-ai/cordis';
import type { DataQualityService } from './service.js';
/**
 * Register the optional command on a context that already provides `commands`.
 * @param ctx - the command-service context.
 * @param service - the mounted data-quality service.
 */
export declare function registerDataQualityCommand(ctx: Context, service: DataQualityService): void;
//# sourceMappingURL=commands.d.ts.map