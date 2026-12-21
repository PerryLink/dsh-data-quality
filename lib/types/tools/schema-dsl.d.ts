/**
 * Model-facing parameter docs for table schemas. The runtime validator lives
 * in `src/schema.ts`; this constant keeps the tool-schema description and the
 * validator vocabulary in one place.
 * @module dsh-data-quality/tools-schema-dsl
 */
/** Description of the inline table-schema object accepted by tools. */
export declare const TABLE_SCHEMA_DESCRIPTION: string;
/** Inline schema parameter for tool definitions. */
export declare const TABLE_SCHEMA_PARAM: {
    readonly type: "json";
    readonly description: string;
};
/** Optional worksheet selector for Office workbooks. */
export declare const SHEET_PARAM_DESCRIPTION = "Exact worksheet name when the dataset is an Office workbook (.xls/.xlsx/.ods); required when the workbook has multiple sheets.";
//# sourceMappingURL=schema-dsl.d.ts.map