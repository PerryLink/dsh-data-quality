/**
 * Supported dataset filename suffixes. A suffix determines the parser (and
 * whether the file must pass through the optional Office bridge); a trailing
 * `.gz` marks a gzip-compressed text dataset. The longest matching suffix wins
 * so `.csv.gz` is not mistaken for an unknown extension.
 * @module dsh-data-quality/formats
 */
/** Every extension the plugin understands, in default display order. */
export const DATASET_EXTENSIONS = [
    { extension: '.csv', format: 'csv', compressed: false, office: false },
    { extension: '.tsv', format: 'tsv', compressed: false, office: false },
    { extension: '.json', format: 'json', compressed: false, office: false },
    { extension: '.jsonl', format: 'jsonl', compressed: false, office: false },
    { extension: '.csv.gz', format: 'csv', compressed: true, office: false },
    { extension: '.tsv.gz', format: 'tsv', compressed: true, office: false },
    { extension: '.json.gz', format: 'json', compressed: true, office: false },
    { extension: '.jsonl.gz', format: 'jsonl', compressed: true, office: false },
    { extension: '.xlsx', format: 'xlsx', compressed: false, office: true },
    { extension: '.xls', format: 'xls', compressed: false, office: true },
    { extension: '.ods', format: 'ods', compressed: false, office: true },
];
/** Default extension whitelist used by the plugin configuration. */
export const DEFAULT_ALLOWED_EXTENSIONS = DATASET_EXTENSIONS.map((entry) => entry.extension);
const KNOWN = new Map(DATASET_EXTENSIONS.map((entry) => [entry.extension, entry]));
const BY_LENGTH = [...DATASET_EXTENSIONS].sort((left, right) => right.extension.length - left.extension.length);
/** Whether `extension` is one of the suffixes the plugin can parse. */
export function isKnownDatasetExtension(extension) {
    return KNOWN.has(extension);
}
/** Describe a known suffix, or undefined. */
export function datasetExtensionOf(extension) {
    return KNOWN.get(extension);
}
/**
 * Find the dataset suffix of a path. Matching is case-insensitive and tries
 * the longest suffix first (`.csv.gz` before `.gz`-less candidates).
 * @param filePath - absolute or relative path.
 * @returns the matched extension descriptor, or undefined for an unknown suffix.
 */
export function matchDatasetExtension(filePath) {
    const lower = filePath.toLowerCase();
    for (const candidate of BY_LENGTH) {
        if (lower.endsWith(candidate.extension))
            return candidate;
    }
    return undefined;
}
/** Whether a format is an Office document handled by the optional bridge. */
export function isOfficeFormat(format) {
    return format === 'xlsx' || format === 'xls' || format === 'ods';
}
//# sourceMappingURL=formats.js.map