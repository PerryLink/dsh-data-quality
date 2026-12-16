/**
 * Dataset loading for `dsh-data-quality`: workspace-confined path resolution,
 * size/row guards, and deterministic parsers for CSV/TSV/JSON/JSONL. All
 * parsing is hand-rolled (no external runtime dependencies) and bounded by
 * the resolved config; oversized inputs reject loudly with actionable hints.
 * @module dsh-data-quality/dataset
 */

import { open, realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { TextDecoder, promisify } from 'node:util'
import { gunzip as gunzipCallback } from 'node:zlib'
import { HarnessError } from '@deepseek-ai/dsh-error'
import type { JsonValue } from '@deepseek-ai/dsh-util-values'
import type { ResolvedConfig } from './config.ts'
import { isOfficeFormat, matchDatasetExtension, type DatasetExtension, type DatasetFormat } from './formats.ts'

const gunzip = promisify(gunzipCallback)

/** One cell of a tabular dataset: a JSON scalar, `null` for missing, or a nested JSON value (document rows). */
export type Cell = JsonValue

/** One dataset row keyed by column name. */
export type Row = Record<string, Cell>

/** Text encodings this plugin accepts for dataset files. */
export type SourceEncoding = 'utf-8' | 'gbk'

/** Detected file encoding metadata (BOM presence + UTF-8 validity + the accepted source encoding). */
export interface EncodingInfo {
  /** `'utf-8'` when a UTF-8 byte-order mark was present, else `null`. */
  readonly bom: 'utf-8' | null
  /** Whether the bytes decode as valid UTF-8 (no replacement characters forced). */
  readonly validUtf8: boolean
  /**
   * Encoding the bytes were decoded from. A `'gbk'` file (the decoder also
   * accepts GB18030) is transcoded to UTF-8 on read; `validUtf8` stays `false`
   * because the source bytes are not UTF-8.
   */
  readonly sourceEncoding: SourceEncoding
}

/** A tabular dataset: ordered columns plus rows. */
export interface Table {
  /** Column names in file order. */
  readonly columns: string[]
  /** Rows, each carrying every declared column (missing cells are `null`). */
  readonly rows: Row[]
  /** Detected file encoding; present only for tables loaded from a file. */
  readonly encoding?: EncodingInfo
  /** Content identity of the source file (and an Office conversion, when one ran). */
  readonly source?: DatasetSourceInfo
}

/** One source identity for a loaded dataset. */
export interface DatasetSourceInfo {
  /** SHA-256 of the original file bytes as they were read. */
  readonly sha256: string
  /** Byte length of the original file. */
  readonly bytes: number
  /** Detected parser family. */
  readonly format: DatasetFormat
  /** Matched filename suffix. */
  readonly extension: string
  /** Whether the original bytes were gzip-compressed. */
  readonly compressed: boolean
  /** Present when an Office document was converted to CSV before parsing. */
  readonly conversion?: {
    /** Converted parser format (currently always `csv`). */
    readonly format: 'csv'
    /** Sheet passed to the Office bridge, when any. */
    readonly sheet?: string
    /** SHA-256 of the converted bytes. */
    readonly sha256: string
    /** Byte length of the converted file. */
    readonly bytes: number
    /** Conversion label such as `xlsx->csv`. */
    readonly label: string
  }
}

/** The root form a document load returns (citation checking walks this). */
export type DocumentRoot =
  | { readonly kind: 'table'; readonly columns: string[]; readonly rows: Row[]; readonly source?: DatasetSourceInfo }
  | { readonly kind: 'json'; readonly value: unknown; readonly source?: DatasetSourceInfo }

/** Raised for every user-facing dataset failure; `code` is stable for tests and tooling. */
export class DatasetError extends HarnessError {
  /**
   * @param code - stable machine-readable reason.
   * @param message - actionable human-readable detail.
   */
  constructor(
    override readonly code:
      | 'path-escape'
      | 'extension-denied'
      | 'not-found'
      | 'too-large'
      | 'too-many-rows'
      | 'malformed'
      | 'encoding'
      | 'not-tabular'
      | 'unsupported-format',
    message: string,
  ) {
    super(message, code)
    this.name = 'DatasetError'
  }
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
export function resolveWorkspacePath(root: string, requested: string, config: ResolvedConfig): string {
  if (requested.trim() === '') {
    throw new DatasetError('path-escape', 'dataset path must not be empty')
  }
  const resolvedRoot = path.resolve(root)
  const resolved = path.resolve(resolvedRoot, requested)
  if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
    throw new DatasetError(
      'path-escape',
      `path ${JSON.stringify(requested)} resolves outside the workspace root ${JSON.stringify(resolvedRoot)}`,
    )
  }
  const info = matchDatasetExtension(resolved)
  if (info === undefined || !config.allowedExtensions.includes(info.extension)) {
    const ext = path.extname(resolved).toLowerCase()
    throw new DatasetError(
      'extension-denied',
      `extension ${JSON.stringify(info?.extension ?? ext)} is not in allowedExtensions (${config.allowedExtensions.join(', ')})`,
    )
  }
  return resolved
}

/**
 * Resolve an arbitrary workspace file (schema JSON, exported HTML) without
 * applying the dataset extension whitelist. Containment still uses
 * `path.resolve`; callers that read must use the Real variant below.
 * @param root - absolute workspace root.
 * @param requested - caller-supplied path.
 * @returns the normalized absolute path inside `root`.
 */
export function resolveWorkspaceFilePath(root: string, requested: string): string {
  if (requested.trim() === '') {
    throw new DatasetError('path-escape', 'workspace path must not be empty')
  }
  const resolvedRoot = path.resolve(root)
  const resolved = path.resolve(resolvedRoot, requested)
  if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
    throw new DatasetError(
      'path-escape',
      `path ${JSON.stringify(requested)} resolves outside the workspace root ${JSON.stringify(resolvedRoot)}`,
    )
  }
  return resolved
}

/**
 * Resolve the deepest existing ancestor of `absolute` to its real path and
 * re-append the not-yet-existing segments. Output paths are usually absent, so
 * resolving the file itself would fail; the ancestor is what can be a symlink.
 * @param absolute - normalized absolute path.
 * @returns the real absolute path (or the input when no ancestor resolves).
 */
async function realPathOf(absolute: string): Promise<string> {
  const missing: string[] = []
  let cursor = absolute
  for (;;) {
    try {
      const real = await realpath(cursor)
      return missing.length === 0 ? real : path.join(real, ...missing.reverse())
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'ENOENT' && code !== 'ENOTDIR') throw error
    }
    const parent = path.dirname(cursor)
    if (parent === cursor) return absolute
    missing.push(path.basename(cursor))
    cursor = parent
  }
}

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
export async function resolveWorkspacePathReal(root: string, requested: string, config: ResolvedConfig): Promise<string> {
  const lexical = resolveWorkspacePath(root, requested, config)
  const realRoot = await realPathOf(path.resolve(root))
  const realTarget = await realPathOf(lexical)
  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    throw new DatasetError(
      'path-escape',
      `path ${JSON.stringify(requested)} resolves outside the workspace root ${JSON.stringify(realRoot)} through a symbolic link`,
    )
  }
  return realTarget
}

/**
 * Real-path containment check for a non-dataset workspace file (schema or
 * HTML export) without the dataset extension whitelist.
 * @param root - absolute workspace root.
 * @param requested - caller-supplied path.
 * @returns the resolved real absolute path.
 */
export async function resolveWorkspaceFilePathReal(root: string, requested: string): Promise<string> {
  const lexical = resolveWorkspaceFilePath(root, requested)
  const realRoot = await realPathOf(path.resolve(root))
  const realTarget = await realPathOf(lexical)
  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    throw new DatasetError(
      'path-escape',
      `path ${JSON.stringify(requested)} resolves outside the workspace root ${JSON.stringify(realRoot)} through a symbolic link`,
    )
  }
  return realTarget
}

/**
 * Short deterministic fingerprint of a dataset path, used in storage keys.
 * @param datasetPath - the workspace-relative dataset path as callers gave it.
 * @returns an 8-hex-char fingerprint.
 */
export function pathFingerprint(datasetPath: string): string {
  return createHash('sha256').update(datasetPath).digest('hex').slice(0, 8)
}

/** Assert the abort signal has not fired; throws the signal reason otherwise. */
export function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted === true) {
    throw signal.reason instanceof Error ? signal.reason : new Error('operation aborted')
  }
}

/**
 * Decode file bytes strictly: UTF-8 first (with an optional BOM), then
 * GBK/GB18030. Bytes that decode as neither are rejected loudly instead of
 * being silently rewritten as U+FFFD. A GBK input is transcoded to UTF-8 text.
 * @param buffer - raw file bytes.
 * @returns the decoded text plus its encoding metadata.
 */
function decodeDatasetBuffer(buffer: Uint8Array): { text: string; encoding: EncodingInfo } {
  const bom = buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf ? 'utf-8' : null
  const body = bom === 'utf-8' ? buffer.subarray(3) : buffer
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(body)
    return { text, encoding: { bom, validUtf8: true, sourceEncoding: 'utf-8' } }
  } catch {
    if (bom === 'utf-8') {
      throw new DatasetError(
        'encoding',
        'dataset starts with a UTF-8 BOM but the remaining bytes are not valid UTF-8; re-export it as UTF-8 (no file was written)',
      )
    }
  }
  let decoder: TextDecoder
  try {
    decoder = new TextDecoder('gbk', { fatal: true })
  } catch {
    throw new DatasetError(
      'encoding',
      'dataset is not valid UTF-8, and this Node.js build has no GBK/GB18030 decoder (full ICU is required); convert the file to UTF-8 and retry (no file was written)',
    )
  }
  try {
    const text = decoder.decode(body)
    return { text, encoding: { bom: null, validUtf8: false, sourceEncoding: 'gbk' } }
  } catch {
    throw new DatasetError(
      'encoding',
      'dataset is neither valid UTF-8 nor valid GBK/GB18030 (UTF-16 and other encodings are not supported); convert it to UTF-8 and retry (no file was written)',
    )
  }
}

/**
 * Classify dataset bytes without producing the decoded text.
 * @param buffer - raw file bytes.
 * @returns the encoding metadata.
 */
export function detectEncoding(buffer: Uint8Array): EncodingInfo {
  return decodeDatasetBuffer(buffer).encoding
}

/**
 * Read raw file bytes under the configured byte cap.
 * @param absolutePath - normalized absolute path.
 * @param config - resolved config (size cap).
 * @param signal - optional abort signal honored around the read.
 * @returns the raw bytes and byte length.
 */
export async function readFileBytesCapped(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<{ bytes: Uint8Array; sha256: string }> {
  throwIfAborted(signal)
  let info
  try {
    info = await stat(absolutePath)
  } catch {
    throw new DatasetError('not-found', `dataset file not found: ${absolutePath}`)
  }
  if (!info.isFile()) {
    throw new DatasetError('not-found', `dataset path is not a file: ${absolutePath}`)
  }
  const capBytes = config.maxFileSizeMB * 1024 * 1024
  if (info.size > capBytes) {
    throw new DatasetError(
      'too-large',
      `dataset is ${(info.size / 1024 / 1024).toFixed(1)} MiB, above the ${config.maxFileSizeMB} MiB cap; split the file or raise maxFileSizeMB`,
    )
  }
  const handle = await open(absolutePath, 'r')
  try {
    throwIfAborted(signal)
    const buffer = await handle.readFile()
    return { bytes: buffer, sha256: createHash('sha256').update(buffer).digest('hex') }
  } finally {
    await handle.close()
  }
}

/**
 * Build the source identity for bytes read from one dataset file.
 * @param bytes - raw file bytes.
 * @param sha256 - precomputed digest of those bytes.
 * @param info - matched extension descriptor.
 * @returns the durable source metadata.
 */
export function datasetSourceOf(bytes: Uint8Array, sha256: string, info: DatasetExtension): DatasetSourceInfo {
  return {
    sha256,
    bytes: bytes.byteLength,
    format: info.format,
    extension: info.extension,
    compressed: info.compressed,
  }
}

/**
 * Read a text dataset under the size cap, decompressing gzip and detecting its
 * encoding. Office documents are rejected here; the provider's optional
 * `ctx.officeKit` bridge converts those to CSV before this function is called.
 * @param absolutePath - normalized absolute path (from {@link resolveWorkspacePath}).
 * @param config - resolved config (size cap).
 * @param signal - optional abort signal honored around the read.
 * @returns decoded text, encoding metadata, and source identity.
 */
export async function readDatasetFile(
  absolutePath: string,
  config: ResolvedConfig,
  signal?: AbortSignal,
): Promise<{ text: string; encoding: EncodingInfo; source: DatasetSourceInfo }> {
  const info = matchDatasetExtension(absolutePath)
  if (info === undefined) {
    throw new DatasetError('unsupported-format', `unsupported dataset extension in ${JSON.stringify(absolutePath)}`)
  }
  if (isOfficeFormat(info.format)) {
    throw new DatasetError(
      'unsupported-format',
      `Office dataset ${JSON.stringify(path.basename(absolutePath))} requires the optional ctx.officeKit bridge; mount a profile with Office support or export the workbook as CSV/TSV`,
    )
  }
  const { bytes, sha256 } = await readFileBytesCapped(absolutePath, config, signal)
  const capBytes = config.maxFileSizeMB * 1024 * 1024
  let payload: Uint8Array = bytes
  if (info.compressed) {
    throwIfAborted(signal)
    try {
      payload = await gunzip(bytes, { maxOutputLength: capBytes + 1 })
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'ERR_BUFFER_TOO_LARGE' || error instanceof RangeError) {
        throw new DatasetError(
          'too-large',
          `dataset decompresses above the ${config.maxFileSizeMB} MiB cap; split the file or raise maxFileSizeMB`,
        )
      }
      throw new DatasetError(
        'malformed',
        `dataset is not a valid gzip stream: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
    if (payload.byteLength > capBytes) {
      throw new DatasetError(
        'too-large',
        `dataset decompresses to ${(payload.byteLength / 1024 / 1024).toFixed(1)} MiB, above the ${config.maxFileSizeMB} MiB cap; split the file or raise maxFileSizeMB`,
      )
    }
  }
  const { text, encoding } = decodeDatasetBuffer(payload)
  return { text, encoding, source: datasetSourceOf(bytes, sha256, info) }
}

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
export function parseDelimited(text: string, delimiter: string, config: ResolvedConfig, signal?: AbortSignal): Table {
  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false
  const pushField = (): void => {
    record.push(field)
    field = ''
  }
  const pushRecord = (): void => {
    pushField()
    // Skip truly blank lines (a record of one empty field), as RFC-4180
    // writers commonly emit a trailing empty line.
    if (record.length === 1 && record[0] === '') {
      record = []
      field = ''
      return
    }
    records.push(record)
    record = []
    if (records.length % 1024 === 0) throwIfAborted(signal)
    if (records.length - 1 > config.maxRows) {
      throw new DatasetError(
        'too-many-rows',
        `dataset exceeds the ${config.maxRows} row cap; use the sample parameter or raise maxRows`,
      )
    }
  }
  let index = 0
  while (index < text.length) {
    const char = text[index] as string
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"'
          index += 2
          continue
        }
        inQuotes = false
        index += 1
        continue
      }
      field += char
      index += 1
      continue
    }
    if (char === '"' && field.trim() === '') {
      // A quote opens a quoted field only at the field start; a quote in the
      // middle of an unquoted value (e.g. `12" pipe`) stays literal text.
      field = ''
      inQuotes = true
      index += 1
      continue
    }
    if (char === delimiter) {
      pushField()
      index += 1
      continue
    }
    if (char === '\r') {
      index += 1
      continue
    }
    if (char === '\n') {
      pushRecord()
      index += 1
      continue
    }
    field += char
    index += 1
  }
  if (inQuotes) {
    throw new DatasetError(
      'malformed',
      'unterminated quoted field at end of file; close the quote or remove the stray quote',
    )
  }
  if (field !== '' || record.length > 0) pushRecord()

  const header = records[0]
  if (header === undefined || (header.length === 1 && header[0] === '')) {
    throw new DatasetError('malformed', 'dataset has no header row')
  }
  const columns = header.map((name) => name.trim())
  if (columns.some((name) => name === '')) {
    throw new DatasetError('malformed', 'header contains an empty column name')
  }
  if (new Set(columns).size !== columns.length) {
    throw new DatasetError('malformed', 'header contains duplicate column names')
  }
  const rows: Row[] = []
  for (let i = 1; i < records.length; i++) {
    const cells = records[i] as string[]
    if (cells.length > columns.length) {
      throw new DatasetError('malformed', `row ${i + 1} has ${cells.length} fields but the header has ${columns.length}`)
    }
    const out: Row = {}
    for (let c = 0; c < columns.length; c++) {
      const raw = cells[c]
      out[columns[c] as string] = raw === undefined || raw === '' ? null : raw
    }
    rows.push(out)
  }
  return { columns, rows }
}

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
export function parseJsonTable(text: string, extension: string, config: ResolvedConfig, signal?: AbortSignal): Table {
  const values = extension === '.jsonl' ? parseJsonLines(text) : parseJsonDocument(text)
  const items = Array.isArray(values) ? values : [values]
  if (items.length > config.maxRows) {
    throw new DatasetError(
      'too-many-rows',
      `dataset exceeds the ${config.maxRows} row cap; use the sample parameter or raise maxRows`,
    )
  }
  const rows: Row[] = []
  const columns: string[] = []
  const seen = new Set<string>()
  for (const [index, item] of items.entries()) {
    if (index % 1024 === 0) throwIfAborted(signal)
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new DatasetError(
        'not-tabular',
        `row ${index + 1} is not a flat object; profiling/cleaning/verification need a tabular dataset (array of objects)`,
      )
    }
    const row = item as Row
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key)
        columns.push(key)
      }
    }
    rows.push(row)
  }
  return { columns, rows: rows.map((row) => normalizeRow(row, columns)) }
}

/** Fill absent columns with `null` so every row carries every column. */
function normalizeRow(row: Row, columns: string[]): Row {
  const out: Row = {}
  for (const column of columns) {
    const value = row[column]
    out[column] = value === undefined ? null : value
  }
  return out
}

/** Parse one JSON document; failures become a loud malformed error. */
function parseJsonDocument(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch (error) {
    throw new DatasetError('malformed', `invalid JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Parse JSONL (one JSON value per non-empty line); failures name the line. */
function parseJsonLines(text: string): unknown[] {
  const out: unknown[] = []
  const lines = text.split(/\r?\n/u)
  for (const [index, line] of lines.entries()) {
    if (line.trim() === '') continue
    try {
      out.push(JSON.parse(line))
    } catch {
      throw new DatasetError('malformed', `invalid JSON on line ${index + 1}`)
    }
  }
  return out
}

/**
 * Load a tabular dataset from a file already resolved inside the workspace.
 * @param absolutePath - normalized absolute dataset path.
 * @param config - resolved config.
 * @param signal - optional abort signal.
 * @returns the parsed table.
 */
export async function loadTable(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<Table> {
  const info = matchDatasetExtension(absolutePath)
  if (info === undefined) {
    throw new DatasetError('unsupported-format', `unsupported dataset extension in ${JSON.stringify(absolutePath)}`)
  }
  if (isOfficeFormat(info.format)) {
    throw new DatasetError(
      'unsupported-format',
      `Office dataset ${JSON.stringify(path.basename(absolutePath))} requires the optional ctx.officeKit bridge`,
    )
  }
  const { text, encoding, source } = await readDatasetFile(absolutePath, config, signal)
  throwIfAborted(signal)
  if (info.format === 'csv') return { ...parseDelimited(text, ',', config, signal), encoding, source }
  if (info.format === 'tsv') return { ...parseDelimited(text, '\t', config, signal), encoding, source }
  const syntheticExtension = info.format === 'jsonl' ? '.jsonl' : '.json'
  return { ...parseJsonTable(text, syntheticExtension, config, signal), encoding, source }
}

/**
 * Load a dataset as a citation-checkable document root: CSV/TSV become
 * `{ columns, rows }` (so `rows[3].nav` resolves), JSON is the parsed value,
 * JSONL is the array of parsed lines.
 * @param absolutePath - normalized absolute dataset path.
 * @param config - resolved config.
 * @param signal - optional abort signal.
 * @returns the document root.
 */
export async function loadDocument(absolutePath: string, config: ResolvedConfig, signal?: AbortSignal): Promise<DocumentRoot> {
  const info = matchDatasetExtension(absolutePath)
  if (info === undefined) {
    throw new DatasetError('unsupported-format', `unsupported dataset extension in ${JSON.stringify(absolutePath)}`)
  }
  if (isOfficeFormat(info.format)) {
    throw new DatasetError(
      'unsupported-format',
      `Office dataset ${JSON.stringify(path.basename(absolutePath))} requires the optional ctx.officeKit bridge`,
    )
  }
  if (info.format === 'json') {
    const { text, source } = await readDatasetFile(absolutePath, config, signal)
    return { kind: 'json', value: parseJsonDocument(text), source }
  }
  if (info.format === 'jsonl') {
    const { text, source } = await readDatasetFile(absolutePath, config, signal)
    return { kind: 'json', value: parseJsonLines(text), source }
  }
  const table = await loadTable(absolutePath, config, signal)
  return {
    kind: 'table',
    columns: table.columns,
    rows: table.rows,
    ...(table.source === undefined ? {} : { source: table.source }),
  }
}

/**
 * Deterministic systematic sample: every `ceil(total / count)`-th row from
 * index 0. No clock, no RNG — the same input always yields the same sample.
 * @param rows - full row list.
 * @param count - requested sample size.
 * @returns the sampled rows (identity when `count >= rows.length`).
 */
export function sampleRows(rows: Row[], count: number): Row[] {
  if (!Number.isSafeInteger(count) || count <= 0) {
    throw new DatasetError('malformed', `sample must be a positive integer, got ${String(count)}`)
  }
  if (count >= rows.length) return rows
  const stride = Math.ceil(rows.length / count)
  const picked = new Set<number>()
  for (let i = 0; i < rows.length; i += stride) picked.add(i)
  // ceil-stride can return fewer than requested (e.g. 10 rows, count 6 -> 5);
  // top up deterministically from the end so the sample size is honoured.
  for (let i = rows.length - 1; picked.size < count && i >= 0; i -= 1) picked.add(i)
  return [...picked].sort((a, b) => a - b).map((i) => rows[i] as Row)
}

/**
 * Missingness: `null`, `undefined`, or a string empty after trimming. A
 * whitespace-only cell counts as missing even before any `trim` clean rule.
 * @param cell - the cell to test (`undefined` when the column is absent).
 * @returns whether the cell is missing.
 */
export function isMissing(cell: Cell | undefined): boolean {
  if (cell === null || cell === undefined) return true
  if (typeof cell === 'string') return cell.trim() === ''
  return false
}

/** Strict full-string numeric parse (no thousands separators, no unit suffixes). */
export function parseNumeric(cell: Cell | undefined): number | undefined {
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : undefined
  if (typeof cell !== 'string') return undefined
  const text = cell.trim()
  if (text === '') return undefined
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/u.test(text)) return undefined
  const value = Number(text)
  return Number.isFinite(value) ? value : undefined
}

const DATE_PATTERNS: readonly RegExp[] = [
  /^(\d{4})-(\d{1,2})-(\d{1,2})$/u,
  /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/u,
  /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/u,
]

/** Deterministic date-format labels in {@link DATE_PATTERNS} order. */
const DATE_FORMATS = ['iso-date', 'slash-date', 'datetime'] as const

/** The format label of a recognized date cell (source pattern, not the epoch). */
export type DateFormat = (typeof DATE_FORMATS)[number]

/** A recognized date cell: its parsed epoch plus the source format label. */
export interface DateParse {
  /** Epoch milliseconds (UTC). */
  readonly epoch: number
  /** Which {@link DATE_PATTERNS} entry matched. */
  readonly format: DateFormat
}

/** Parse one date cell to its epoch plus format; `undefined` when unrecognized. */
function parseDateCellInternal(cell: Cell | undefined): DateParse | undefined {
  if (typeof cell !== 'string') return undefined
  const text = cell.trim()
  for (const [index, pattern] of DATE_PATTERNS.entries()) {
    const match = pattern.exec(text)
    if (match === null) continue
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const hour = Number(match[4] ?? 0)
    const minute = Number(match[5] ?? 0)
    const second = Number(match[6] ?? 0)
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return undefined
    const localEpoch = Date.UTC(year, month - 1, day, hour, minute, second)
    const check = new Date(localEpoch)
    if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return undefined
    const format = DATE_FORMATS[index]
    if (format === undefined) return undefined
    let epoch = localEpoch
    if (format === 'datetime') {
      const offsetMatch = /(Z|[+-]\d{2}:?\d{2})$/u.exec(text)
      if (offsetMatch !== null && offsetMatch[1] !== 'Z') {
        const token = offsetMatch[1]!
        const offsetHours = Number(token.slice(1, 3))
        const offsetMinutes = Number(token.slice(4).replace(':', ''))
        if (offsetHours > 23 || offsetMinutes > 59) return undefined
        const offsetMs = (offsetHours * 60 + offsetMinutes) * 60_000
        epoch = token.startsWith('+') ? localEpoch - offsetMs : localEpoch + offsetMs
      }
    }
    return { epoch, format }
  }
  return undefined
}

/**
 * Deterministic date parse to epoch milliseconds. Accepts `YYYY-MM-DD`,
 * `YYYY/MM/DD`, and ISO-like datetimes (date-only forms read as UTC midnight).
 * Calendar-invalid dates (e.g. 2025-13-40) reject. Returns `undefined` when
 * the cell is not a recognized date.
 * @param cell - the cell to parse (`undefined` when the column is absent).
 * @returns epoch milliseconds, or `undefined`.
 */
export function parseDate(cell: Cell | undefined): number | undefined {
  return parseDateCellInternal(cell)?.epoch
}

/**
 * Parse one date cell to its epoch plus source format label.
 * @param cell - the cell to parse (`undefined` when the column is absent).
 * @returns the parsed date, or `undefined` when the cell is not a recognized date.
 */
export function parseDateCell(cell: Cell | undefined): DateParse | undefined {
  return parseDateCellInternal(cell)
}

/**
 * The format label of a recognized date cell (`iso-date` / `slash-date` /
 * `datetime`); `undefined` when the cell is not a recognized date. Used to
 * measure a date column's format consistency.
 * @param cell - the cell to inspect (`undefined` when the column is absent).
 * @returns the source format label, or `undefined`.
 */
export function dateFormatOf(cell: Cell | undefined): DateFormat | undefined {
  return parseDateCellInternal(cell)?.format
}

/** Boolean parse: true/false/yes/no/1/0, case-insensitive. */
export function parseBoolean(cell: Cell | undefined): boolean | undefined {
  if (typeof cell === 'boolean') return cell
  if (typeof cell !== 'string') return undefined
  const text = cell.trim().toLowerCase()
  if (text === 'true' || text === 'yes' || text === '1') return true
  if (text === 'false' || text === 'no' || text === '0') return false
  return undefined
}
