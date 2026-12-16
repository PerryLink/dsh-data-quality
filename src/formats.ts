/**
 * Supported dataset filename suffixes. A suffix determines the parser (and
 * whether the file must pass through the optional Office bridge); a trailing
 * `.gz` marks a gzip-compressed text dataset. The longest matching suffix wins
 * so `.csv.gz` is not mistaken for an unknown extension.
 * @module dsh-data-quality/formats
 */

/** The tabular formats this plugin can parse. */
export type DatasetFormat = 'csv' | 'tsv' | 'json' | 'jsonl' | 'xlsx' | 'xls' | 'ods'

/** One accepted dataset extension and what it means to the loaders. */
export interface DatasetExtension {
  /** Lowercase, dot-prefixed suffix exactly as accepted by config. */
  readonly extension: string
  /** Parser family selected by this suffix. */
  readonly format: DatasetFormat
  /** Whether the bytes are gzip-compressed before parsing. */
  readonly compressed: boolean
  /** Whether this suffix requires the optional `ctx.officeKit` bridge. */
  readonly office: boolean
}

/** Every extension the plugin understands, in default display order. */
export const DATASET_EXTENSIONS: readonly DatasetExtension[] = [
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
] as const

/** Default extension whitelist used by the plugin configuration. */
export const DEFAULT_ALLOWED_EXTENSIONS: readonly string[] = DATASET_EXTENSIONS.map((entry) => entry.extension)

const KNOWN = new Map(DATASET_EXTENSIONS.map((entry) => [entry.extension, entry]))
const BY_LENGTH = [...DATASET_EXTENSIONS].sort((left, right) => right.extension.length - left.extension.length)

/** Whether `extension` is one of the suffixes the plugin can parse. */
export function isKnownDatasetExtension(extension: string): boolean {
  return KNOWN.has(extension)
}

/** Describe a known suffix, or undefined. */
export function datasetExtensionOf(extension: string): DatasetExtension | undefined {
  return KNOWN.get(extension)
}

/**
 * Find the dataset suffix of a path. Matching is case-insensitive and tries
 * the longest suffix first (`.csv.gz` before `.gz`-less candidates).
 * @param filePath - absolute or relative path.
 * @returns the matched extension descriptor, or undefined for an unknown suffix.
 */
export function matchDatasetExtension(filePath: string): DatasetExtension | undefined {
  const lower = filePath.toLowerCase()
  for (const candidate of BY_LENGTH) {
    if (lower.endsWith(candidate.extension)) return candidate
  }
  return undefined
}

/** Whether a format is an Office document handled by the optional bridge. */
export function isOfficeFormat(format: DatasetFormat): boolean {
  return format === 'xlsx' || format === 'xls' || format === 'ods'
}

