/**
 * v2.0 P0 locale-aware tabular parser & Node sqlite compatibility wrapper for `dsh-data-quality`:
 * - Auto-detects CSV delimiter (`,`, `;`, `\t`, `|`) and UTF-8 BOM.
 * - Locale-confirmed numeric parsing (never misparses European `1.234,56` as US thousands),
 *   supporting currency symbols (`¥`, `$`), `%`, and Chinese financial units (`万`, `亿`).
 * - Cross-version `node:sqlite` constructor resolver (`Database ?? DatabaseSync`) with
 *   mandatory `readOnly: true` + `defensive` guard.
 *
 * @module dsh-data-quality/v2-locale-parser
 */
export type NumberLocale = 'us' | 'eu';
/** Detect the dominant CSV delimiter from the first non-empty line. */
export declare function detectCsvDelimiter(sample: string): ',' | ';' | '\t' | '|';
/**
 * Parse a financial/tabular numeric string ONLY under an explicit `locale`
 * (`'us'` = `1,234.56`; `'eu'` = `1.234,56`). Supports `¥`, `$`, `%`, `万`, `亿`.
 */
export declare function parseLocaleNumber(raw: string, locale?: NumberLocale): number | null;
/**
 * Cross-version Node `node:sqlite` constructor resolver (`Database ?? DatabaseSync`),
 * compatible with both Node 22/24 and Node 26.11+, enforcing read-only options.
 */
export declare function resolveSqliteConstructor(sqliteModule: {
    readonly Database?: new (path: string, options?: Record<string, unknown>) => unknown;
    readonly DatabaseSync?: new (path: string, options?: Record<string, unknown>) => unknown;
}): {
    readonly Ctor: new (path: string, options?: Record<string, unknown>) => unknown;
    readonly readOnlyOptions: {
        readonly readOnly: true;
        readonly defensive: true;
    };
};
//# sourceMappingURL=v2-locale-parser.d.ts.map