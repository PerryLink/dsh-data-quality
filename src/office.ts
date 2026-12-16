/**
 * Optional bridge to DSH's Office kit for `.xls` / `.xlsx` / `.ods` inputs.
 * The kit is looked up at call time through `ctx.get('officeKit')`; this module
 * never imports the native Office packages. A converted CSV lives in the
 * kit's bounded output store and is read immediately by the normal dataset
 * parser. Without the bridge an Office dataset fails with an actionable error.
 * @module dsh-data-quality/office
 */

import { basename } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { ResolvedConfig } from './config.ts'
import {
  datasetSourceOf,
  loadTable,
  readFileBytesCapped,
  type DatasetSourceInfo,
  type Table,
} from './dataset.ts'
import { DataQualityError } from './errors.ts'
import { matchDatasetExtension } from './formats.ts'

/** One authorized Office source accepted by the kit. */
interface OfficeSourceLike {
  readonly key: string
  readonly version: string
  readonly bytes: number
  read(signal: AbortSignal, maxBytes: number): Promise<{ readonly bytes: Uint8Array; readonly version: string }>
}

/** The structural surface of the optional `ctx.officeKit` service. */
interface OfficeKitLike {
  convertTo(request: {
    readonly extension: string
    readonly format: string
    readonly sheet?: string
    readonly source: OfficeSourceLike
    readonly output: { readonly owner: string; readonly name: string }
  }, signal?: AbortSignal): Promise<{ readonly path: string; readonly bytes: number }>
}

/** Shape guard for the optional Office kit service. */
function isOfficeKitLike(value: unknown): value is OfficeKitLike {
  if (typeof value !== 'object' || value === null) return false
  return typeof (value as { convertTo?: unknown }).convertTo === 'function'
}

/** Read the optional Office kit from a context without making it required. */
export function officeKitOf(ctx: Context): OfficeKitLike | undefined {
  const kit = ctx.get('officeKit')
  return isOfficeKitLike(kit) ? kit : undefined
}

/** Options for converting an Office dataset. */
export interface OfficeTableOptions {
  /** Exact worksheet name, when the workbook has more than one sheet. */
  readonly sheet?: string | undefined
  /** Output-store owner (the calling session id, when available). */
  readonly owner?: string | undefined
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
export async function loadOfficeTable(
  ctx: Context,
  absolutePath: string,
  config: ResolvedConfig,
  signal: AbortSignal | undefined,
  options: OfficeTableOptions = {},
): Promise<Table & { readonly source: DatasetSourceInfo }> {
  const info = matchDatasetExtension(absolutePath)
  if (info === undefined || info.office !== true) {
    throw new DataQualityError('OFFICE_UNAVAILABLE', `not an Office dataset: ${JSON.stringify(absolutePath)}`)
  }
  const kit = officeKitOf(ctx)
  if (kit === undefined) {
    throw new DataQualityError(
      'OFFICE_UNAVAILABLE',
      `Office dataset ${JSON.stringify(basename(absolutePath))} requires the optional ctx.officeKit bridge; mount a profile with Office support or export the workbook as CSV/TSV`,
    )
  }
  const { bytes, sha256 } = await readFileBytesCapped(absolutePath, config, signal)
  const safeSheet = options.sheet === undefined ? '' : `-${options.sheet.replace(/[^A-Za-z0-9._-]/gu, '_').slice(0, 32)}`
  const stem = basename(absolutePath).replace(/\.[^.]+$/u, '')
  const name = `${sha256.slice(0, 12)}-${stem}${safeSheet}.csv`
  let output: { readonly path: string; readonly bytes: number }
  try {
    output = await kit.convertTo({
      extension: info.format,
      format: 'csv',
      ...(options.sheet === undefined ? {} : { sheet: options.sheet }),
      source: {
        key: `data-quality:${absolutePath}:${sha256}`,
        version: sha256,
        bytes: bytes.byteLength,
        read: async (_signal, _maxBytes) => ({ bytes, version: sha256 }),
      },
      output: { owner: options.owner ?? 'data-quality', name },
    }, signal)
  } catch (error) {
    const hint = options.sheet === undefined
      ? ' If the workbook has multiple sheets, pass the exact sheet name.'
      : ''
    throw new DataQualityError(
      'OFFICE_CONVERSION_FAILED',
      `Office conversion failed for ${JSON.stringify(basename(absolutePath))}.${hint} ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    )
  }
  const table = await loadTable(output.path, config, signal)
  const converted = table.source
  if (converted === undefined) {
    throw new DataQualityError('OFFICE_CONVERSION_FAILED', `Office kit returned an unreadable CSV for ${JSON.stringify(basename(absolutePath))}`)
  }
  const source: DatasetSourceInfo = {
    ...datasetSourceOf(bytes, sha256, info),
    conversion: {
      format: 'csv',
      ...(options.sheet === undefined ? {} : { sheet: options.sheet }),
      sha256: converted.sha256,
      bytes: converted.bytes,
      label: `${info.format}->csv`,
    },
  }
  return { ...table, source }
}

