/**
 * Model-facing parameter docs for table schemas. The runtime validator lives
 * in `src/schema.ts`; this constant keeps the tool-schema description and the
 * validator vocabulary in one place.
 * @module dsh-data-quality/tools-schema-dsl
 */
/** Description of the inline table-schema object accepted by tools. */
export const TABLE_SCHEMA_DESCRIPTION = [
    'A data contract object: { version?: 1, allowExtraColumns?: boolean, columns: { <name>: {',
    'type: "number"|"date"|"boolean"|"string" (required), description?: string,',
    'required?: boolean (column must exist; default true), nullable?: boolean (missing cells allowed; default true),',
    'unique?: boolean (non-missing values unique; default false), min?: number, max?: number (number columns),',
    'pattern?: string, flags?: string (string columns), enum?: string[] } } }.',
    'Unknown keys, mismatched constraint types, invalid/unsafe regexes, and an empty columns map fail loud.',
].join(' ');
/** Inline schema parameter for tool definitions. */
export const TABLE_SCHEMA_PARAM = {
    type: 'json',
    description: TABLE_SCHEMA_DESCRIPTION,
};
/** Optional worksheet selector for Office workbooks. */
export const SHEET_PARAM_DESCRIPTION = 'Exact worksheet name when the dataset is an Office workbook (.xls/.xlsx/.ods); required when the workbook has multiple sheets.';
//# sourceMappingURL=schema-dsl.js.map