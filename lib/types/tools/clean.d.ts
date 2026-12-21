/**
 * The `data_clean` model tool: declarative cleaning rules through
 * `ctx.dataQuality.cleanDataset`. The source file is never overwritten;
 * without `outputPath` the run is preview-only.
 * @module dsh-data-quality/tools/clean
 */
import type { Context } from '@deepseek-ai/cordis';
import type { DataQualityService } from '../service.js';
/**
 * Build the `data_clean` tool definition against a mounted service.
 * @param service - the mounted ctx.dataQuality implementation.
 * @param ctx - plugin context (optional working-directory lookup).
 * @returns the tool definition to register.
 */
export declare function defineCleanTool(service: DataQualityService, ctx: Context): import("@deepseek-ai/dsh-tools").ToolDefinition;
//# sourceMappingURL=clean.d.ts.map