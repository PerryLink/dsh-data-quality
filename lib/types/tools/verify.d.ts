/**
 * The `data_verify` model tool: declarative verification rules through
 * `ctx.dataQuality.verifyDataset`. A failing dataset is a normal result
 * (`passed: false` with evidence), never a tool error.
 * @module dsh-data-quality/tools/verify
 */
import type { Context } from '@deepseek-ai/cordis';
import type { DataQualityService } from '../service.js';
/**
 * Build the `data_verify` tool definition against a mounted service.
 * @param service - the mounted ctx.dataQuality implementation.
 * @param ctx - plugin context (optional working-directory lookup).
 * @returns the tool definition to register.
 */
export declare function defineVerifyTool(service: DataQualityService, ctx: Context): import("@deepseek-ai/dsh-tools").ToolDefinition;
//# sourceMappingURL=verify.d.ts.map