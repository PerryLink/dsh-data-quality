/**
 * Stable, HarnessError-based failures for report, schema, output, and
 * optional-service operations. Dataset/Clean/Verify rule errors keep their own
 * classes for backwards-compatible exports; they all extend HarnessError too.
 * @module dsh-data-quality/errors
 */

import { HarnessError } from '@deepseek-ai/dsh-error'

/** Machine-routable codes used by the data-quality service and tools. */
export type DataQualityErrorCode =
  | 'REPORT_KEY_INVALID'
  | 'REPORT_NOT_FOUND'
  | 'REPORT_STORAGE_DISABLED'
  | 'REPORT_HTML_UNSUPPORTED'
  | 'REPORT_QUERY_INVALID'
  | 'SCHEMA_INVALID'
  | 'SCHEMA_NOT_FOUND'
  | 'INDUSTRY_PRESET_UNKNOWN'
  | 'INVALID_REQUEST'
  | 'OUTPUT_CONFLICT'
  | 'OUTPUT_WRITE_FAILED'
  | 'SANDBOX_DENIED'
  | 'OFFICE_CONVERSION_FAILED'
  | 'OFFICE_UNAVAILABLE'
  | 'REPORT_COMPARE_INVALID'

/**
 * One data-quality domain failure with a stable programmatic code.
 */
export class DataQualityError extends HarnessError {
  /**
   * @param code - stable routing code.
   * @param message - human-readable detail.
   * @param options - optional cause chain.
   */
  constructor(code: DataQualityErrorCode, message: string, options?: ErrorOptions) {
    super(message, code, options)
    this.name = 'DataQualityError'
  }
}
