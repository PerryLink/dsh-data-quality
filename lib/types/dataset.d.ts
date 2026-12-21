/**
 * Dataset loading for `dsh-data-quality`: workspace-confined path resolution,
 * size/row guards, and deterministic parsers for CSV/TSV/JSON/JSONL. All
 * parsing is hand-rolled (no external runtime dependencies) and bounded by
 * the resolved config; oversized inputs reject loudly with actionable hints.
 * @module dsh-data-quality/dataset
 */
import { HarnessError } from '@deepseek-ai/dsh-error';
import type { JsonValue } from '@deepseek-ai/dsh-util-values';
import type { ResolvedConfig } from './config.js';
import { type DatasetExtension, type DatasetFormat } from './formats.js';
/** One cell of a tabular dataset: a JSON scalar, `null` for missing, or a nested JSON value (document rows). */
export type Cell = JsonValue;
/** One dataset row keyed by column name. */
export type Row = Record<string, Cell>;
/** Text encodings this plugin accepts for dataset files. */
export type SourceEncoding = 'utf-8' | 'gbk';
/** Detected file encoding metadata (BOM presence + UTF-8 validity + the accepted source encoding). */
export interface EncodingInfo {
    /** `'utf-8'` when a UTF-8 byte-order mark was present, else `null`. */
    readonly bom: 'utf-8' | null;
    /** Whether the bytes decode as valid UTF-8 (no replacement characters forced). */
    readonly validUtf8: boolean;
    /**
     * Encoding the bytes were decoded from. A `'gbk'` file (the decoder also
     * accepts GB18030) is transcoded to UTF-8 on read; `validUtf8` stays `false`
     * because the source bytes are not UTF-8.
     */
    readonly sourceEncoding: SourceEncoding;
}
/** A tabular dataset: ordered columns plus rows. */
export interface Table {
    /** Column names in file order. */
    readonly columns: string[];
    /** Rows, each carrying every declared column (missing cells are `null`). */
    readonly rows: Row[];
    /** Detected file encoding; present only for tables loaded from a file. */
    readonly encoding?: EncodingInfo;
    /** Content identity of the source file (and an Office conversion, when one ran). */
    readonly source?: DatasetSourceInfo;
}
/** One source identity for a loaded dataset. */
export interface DatasetSourceInfo {
    /** SHA-256 of the original file bytes as they were read. */
    readonly sha256: string;
    /** Byte length of the original file. */
    readonly bytes: number;
    /** Detected parser family. */
    readonly format: DatasetFormat;
    /** Matched filename suffix. */
    readonly extension: string;
    /** Whether the original bytes were gzip-compressed. */
    readonly compressed: boolean;
    /** Present when an Office document was converted to CSV before parsing. */
    readonly conversion?: {
        /** Converted parser format (currently always `csv`). */
        readonly format: 'csv';
        /** Sheet passed to the Office bridge, when any. */
        readonly sheet?: string;
        /** SHA-256 of the converted bytes. */
        readonly sha256: string;
        /** Byte length of the converted file. */
        readonly bytes: number;
        /** Conversion label such as `xlsx->csv`. */
        readonly label: string;
    };
}
/** The root form a document load returns (citation checking walks this). */
export type DocumentRoot = {
    readonly kind: 'table';
    readonly columns: string[];
    readonly rows: Row[];
    readonly source?: DatasetSourceInfo;
} | {
    readonly kind: 'json';
    readonly value: unknown;
    readonly source?: DatasetSourceInfo;
};
/** Raised for every user-facing dataset failure; `code` is stable for tests and tooling. */
export declare class DatasetError extends HarnessError {
    readonly code: 'path-escape' | 'extension-denied' | 'not-found' | 'too-large' | 'too-many-rows' | 'malformed' | 'encoding' | 'not-tabular' | 'unsupported-format';
    /**
     * @param code - stable machine-readable reason.
     * @param message - actionable human-readable detail.
     */
    constructor(code: 'path-escape' | 'extension-denied' | 'not-found' | 'too-large' | 'too-many-rows' | 'malformed' | 'encoding' | 'not-tabular' | 'unsupported-format', message: string);
}
/**
 * Resolve `requested` inside `root`, rejecting escapes and disallowed
 * extensions. Both sides go through `path.resolve` before comparison so
 * Windows backslash/forward-slash mixes never defeat the containment check.
 * @param root - absolute workspace root.
 * @param requested - the caller-supplied path (relative to root, or absolute inside root).
 * @param config - resolved config (extension allowlist).
 * @returns the normalized absolute path inside `root`.
 */
export declare function resolveWorkspacePath(root: string, requested: string, config: ResolvedConfig): string;
/**
 * Resolve an arbitrary workspace file (schema JSON, exported HTML) without
 * applying the dataset extension whitelist. Containment still uses
 * `path.resolve`; callers that read must use the Real variant below.
 * @param root - absolute workspace root.
 * @param requested - caller-supplied path.
 * @returns the normalized absolute path inside `root`.
 */
export declare function resolveWorkspaceFilePath(root: string, requested: string): string;
/**
 * Resolve `requested` inside `root` exactly like {@link resolveWorkspacePath},
 * then re-check containment against real paths. A symbolic link planted in the
 * workspace cannot read or write outside it: existing targets are resolved with
 * `realpath`, and for writes the deepest existing ancestor is resolved so a
 * not-yet-created `sub/out.csv` is checked through a symlinked `sub`.
 * @param root - absolute workspace root.
 * @param requested - the caller-supplied path (relative to root, or absolute inside root).
 * @param config - resolved config (extension allowlist).
 * @returns the real absolute path inside `root`.
 */
export declare function resolveWorkspacePathReal(root: string, requested: string, config: ResolvedConfig): Promise<string>;
/**
 * Real-path containment check for a non-dataset workspace file (schema or
 * HTML export) without the dataset extension whitelist.
 * @param root - absolute workspace root.
 * @param requested - caller-supplied path.
 * @returns the resolved real absolute path.
 */
export declare function resolveWorkspaceFilePathReal(root: string, requested: string): Promise<string>;
/**
 * Short deterministic fingerprint of a dataset path, used in storage keys.
 * @param datasetPath - the workspace-relative dataset path as callers gave it.
 * @returns an 8-hex-char fingerprint.
 */
export declare function pathFingerprint(datasetPath: string): string;
/** Assert the abort signal has not fired; throws the signal reason otherwise. */
export declare function throwIfAborted(signal: AbortSignal | undefined): void;
/**
 * Classify dataset bytes without producing the decoded text.
 * @param buffer - raw file bytes.
 * @returns the encoding metadata.
 */
export declare function detectEncoding(buffer: Uint8Array): EncodingInfo;
/**
 * Read raw file bytes under the configured byte cap.
 * @param absolutePath - normalized absolute path.
 * @param config - resolved config (size cap).
 * @param signal - optional abort signal honored around the read.
 * @returns the raw bytes and byte length.
 */
export declare function readFileBytesCapped(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<{
    bytes: Uint8Array;
    sha256: string;
}>;
/**
 * Build the source identity for bytes read from one dataset file.
 * @param bytes - raw file bytes.
 * @param sha256 - precomputed digest of those bytes.
 * @param info - matched extension descriptor.
 * @returns the durable source metadata.
 */
export declare function datasetSourceOf(bytes: Uint8Array, sha256: string, info: DatasetExtension): DatasetSourceInfo;
/**
 * Read a text dataset under the size cap, decompressing gzip and detecting its
 * encoding. Office documents are rejected here; the provider's optional
 * `ctx.officeKit` bridge converts those to CSV before this function is called.
 * @param absolutePath - normalized absolute path (from {@link resolveWorkspacePath}).
 * @param config - resolved config (size cap).
 * @param signal - optional abort signal honored around the read.
 * @returns decoded text, encoding metadata, and source identity.
 */
export declare function readDatasetFile(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<{
    text: string;
    encoding: EncodingInfo;
    source: DatasetSourceInfo;
}>;
/**
 * Parse CSV/TSV text (RFC-4180-style: quoted fields, `""` escapes, CRLF/LF).
 * The first record is the header; short records pad with `null`, long records
 * fail loud. An empty field parses as `null` (missing).
 * @param text - file text.
 * @param delimiter - field delimiter (`,` or tab).
 * @param config - resolved config (row cap).
 * @param signal - optional abort signal, checked per 1024-record stride.
 * @returns the parsed table.
 */
export declare function parseDelimited(text: string, delimiter: string, config: ResolvedConfig, signal?: AbortSignal): Table;
/**
 * Parse a JSON or JSONL text into a tabular dataset. JSON must be an array of
 * flat objects; JSONL is one object per line. Non-scalar cell values are kept
 * as-is (engines treat them as non-scalar).
 * @param text - file text.
 * @param extension - `.json` or `.jsonl`.
 * @param config - resolved config (row cap).
 * @param signal - optional abort signal.
 * @returns the parsed table.
 */
export declare function parseJsonTable(text: string, extension: string, config: ResolvedConfig, signal?: AbortSignal): Table;
/**
 * Load a tabular dataset from a file already resolved inside the workspace.
 * @param absolutePath - normalized absolute dataset path.
 * @param config - resolved config.
 * @param signal - optional abort signal.
 * @returns the parsed table.
 */
export declare function loadTable(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<Table>;
/**
 * Load a dataset as a citation-checkable document root: CSV/TSV become
 * `{ columns, rows }` (so `rows[3].nav` resolves), JSON is the parsed value,
 * JSONL is the array of parsed lines.
 * @param absolutePath - normalized absolute dataset path.
 * @param config - resolved config.
 * @param signal - optional abort signal.
 * @returns the document root.
 */
export declare function loadDocument(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<DocumentRoot>;
/**
 * Deterministic systematic sample: every `ceil(total / count)`-th row from
 * index 0. No clock, no RNG — the same input always yields the same sample.
 * @param rows - full row list.
 * @param count - requested sample size.
 * @returns the sampled rows (identity when `count >= rows.length`).
 */
export declare function sampleRows(rows: Row[], count: number): Row[];
/**
 * Missingness: `null`, `undefined`, or a string empty after trimming. A
 * whitespace-only cell counts as missing even before any `trim` clean rule.
 * @param cell - the cell to test (`undefined` when the column is absent).
 * @returns whether the cell is missing.
 */
export declare function isMissing(cell: Cell | undefined): boolean;
/** Strict full-string numeric parse (no thousands separators, no unit suffixes). */
export declare function parseNumeric(cell: Cell | undefined): number | undefined;
/** Deterministic date-format labels in {@link DATE_PATTERNS} order. */
declare const DATE_FORMATS: readonly ["iso-date", "slash-date", "datetime"];
/** The format label of a recognized date cell (source pattern, not the epoch). */
export type DateFormat = (typeof DATE_FORMATS)[number];
/** A recognized date cell: its parsed epoch plus the source format label. */
export interface DateParse {
    /** Epoch milliseconds (UTC). */
    readonly epoch: number;
    /** Which {@link DATE_PATTERNS} entry matched. */
    readonly format: DateFormat;
}
/**
 * Deterministic date parse to epoch milliseconds. Accepts `YYYY-MM-DD`,
 * `YYYY/MM/DD`, and ISO-like datetimes (date-only forms read as UTC midnight).
 * Calendar-invalid dates (e.g. 2025-13-40) reject. Returns `undefined` when
 * the cell is not a recognized date.
 * @param cell - the cell to parse (`undefined` when the column is absent).
 * @returns epoch milliseconds, or `undefined`.
 */
export declare function parseDate(cell: Cell | undefined): number | undefined;
/**
 * Parse one date cell to its epoch plus source format label.
 * @param cell - the cell to parse (`undefined` when the column is absent).
 * @returns the parsed date, or `undefined` when the cell is not a recognized date.
 */
export declare function parseDateCell(cell: Cell | undefined): DateParse | undefined;
/**
 * The format label of a recognized date cell (`iso-date` / `slash-date` /
 * `datetime`); `undefined` when the cell is not a recognized date. Used to
 * measure a date column's format consistency.
 * @param cell - the cell to inspect (`undefined` when the column is absent).
 * @returns the source format label, or `undefined`.
 */
export declare function dateFormatOf(cell: Cell | undefined): DateFormat | undefined;
/** Boolean parse: true/false/yes/no/1/0, case-insensitive. */
export declare function parseBoolean(cell: Cell | undefined): boolean | undefined;
export {};
//# sourceMappingURL=dataset.d.ts.map