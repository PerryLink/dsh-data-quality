/**
 * Optional bridge to DSH's Office kit for `.xls` / `.xlsx` / `.ods` inputs.
 * The kit is looked up at call time through `ctx.get('officeKit')`; this module
 * never imports the native Office packages. A converted CSV lives in the
 * kit's bounded output store and is read immediately by the normal dataset
 * parser. Without the bridge an Office dataset fails with an actionable error.
 * @module dsh-data-quality/office
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ResolvedConfig } from './config.js';
import { type DatasetSourceInfo, type Table } from './dataset.js';
/** One authorized Office source accepted by the kit. */
interface OfficeSourceLike {
    readonly key: string;
    readonly version: string;
    readonly bytes: number;
    read(signal: AbortSignal, maxBytes: number): Promise<{
        readonly bytes: Uint8Array;
        readonly version: string;
    }>;
}
/** The structural surface of the optional `ctx.officeKit` service. */
interface OfficeKitLike {
    convertTo(request: {
        readonly extension: string;
        readonly format: string;
        readonly sheet?: string;
        readonly source: OfficeSourceLike;
        readonly output: {
            readonly owner: string;
            readonly name: string;
        };
    }, signal?: AbortSignal): Promise<{
        readonly path: string;
        readonly bytes: number;
    }>;
}
/** Read the optional Office kit from a context without making it required. */
export declare function officeKitOf(ctx: Context): OfficeKitLike | undefined;
/** Options for converting an Office dataset. */
export interface OfficeTableOptions {
    /** Exact worksheet name, when the workbook has more than one sheet. */
    readonly sheet?: string | undefined;
    /** Output-store owner (the calling session id, when available). */
    readonly owner?: string | undefined;
}
/**
 * Convert one workspace Office file to CSV through the optional kit and parse
 * it as a table. The returned source identity names the original workbook
 * bytes and records the conversion that produced the parsed CSV.
 * @param ctx - plugin context.
 * @param absolutePath - resolved absolute path to the Office file.
 * @param config - resolved plugin configuration.
 * @param signal - optional cancellation.
 * @param options - sheet and output-owner selection.
 * @returns the parsed table with source metadata.
 * @throws {DataQualityError} `OFFICE_UNAVAILABLE` when the kit is absent or
 * `OFFICE_CONVERSION_FAILED` when the conversion fails.
 */
export declare function loadOfficeTable(ctx: Context, absolutePath: string, config: ResolvedConfig, signal: AbortSignal | undefined, options?: OfficeTableOptions): Promise<Table & {
    readonly source: DatasetSourceInfo;
}>;
export {};
//# sourceMappingURL=office.d.ts.map