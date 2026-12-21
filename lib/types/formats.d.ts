/**
 * Supported dataset filename suffixes. A suffix determines the parser (and
 * whether the file must pass through the optional Office bridge); a trailing
 * `.gz` marks a gzip-compressed text dataset. The longest matching suffix wins
 * so `.csv.gz` is not mistaken for an unknown extension.
 * @module dsh-data-quality/formats
 */
/** The tabular formats this plugin can parse. */
export type DatasetFormat = 'csv' | 'tsv' | 'json' | 'jsonl' | 'xlsx' | 'xls' | 'ods';
/** One accepted dataset extension and what it means to the loaders. */
export interface DatasetExtension {
    /** Lowercase, dot-prefixed suffix exactly as accepted by config. */
    readonly extension: string;
    /** Parser family selected by this suffix. */
    readonly format: DatasetFormat;
    /** Whether the bytes are gzip-compressed before parsing. */
    readonly compressed: boolean;
    /** Whether this suffix requires the optional `ctx.officeKit` bridge. */
    readonly office: boolean;
}
/** Every extension the plugin understands, in default display order. */
export declare const DATASET_EXTENSIONS: readonly DatasetExtension[];
/** Default extension whitelist used by the plugin configuration. */
export declare const DEFAULT_ALLOWED_EXTENSIONS: readonly string[];
/** Whether `extension` is one of the suffixes the plugin can parse. */
export declare function isKnownDatasetExtension(extension: string): boolean;
/** Describe a known suffix, or undefined. */
export declare function datasetExtensionOf(extension: string): DatasetExtension | undefined;
/**
 * Find the dataset suffix of a path. Matching is case-insensitive and tries
 * the longest suffix first (`.csv.gz` before `.gz`-less candidates).
 * @param filePath - absolute or relative path.
 * @returns the matched extension descriptor, or undefined for an unknown suffix.
 */
export declare function matchDatasetExtension(filePath: string): DatasetExtension | undefined;
/** Whether a format is an Office document handled by the optional bridge. */
export declare function isOfficeFormat(format: DatasetFormat): boolean;
//# sourceMappingURL=formats.d.ts.map