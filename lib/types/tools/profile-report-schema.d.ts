/**
 * Shared JSON-Schema spec for the profile report's canonical value, reused by
 * `data_profile` (its output) and `data_clean` (the `diffPreview` before/after
 * snapshots). One source of truth so the two tools never drift.
 * @module dsh-data-quality/tools-profile-report-schema
 */
/** Source-identity schema shared by reports and tool outputs. */
export declare const SOURCE_INFO_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly sha256: {
            readonly type: "string";
            readonly required: true;
        };
        readonly bytes: {
            readonly type: "number";
            readonly required: true;
        };
        readonly format: {
            readonly type: "string";
            readonly enum: readonly ["csv", "tsv", "json", "jsonl", "xlsx", "xls", "ods"];
            readonly required: true;
        };
        readonly extension: {
            readonly type: "string";
            readonly required: true;
        };
        readonly compressed: {
            readonly type: "boolean";
            readonly required: true;
        };
        readonly conversion: {
            readonly type: "object";
            readonly properties: {
                readonly format: {
                    readonly type: "string";
                    readonly enum: readonly ["csv"];
                    readonly required: true;
                };
                readonly sheet: {
                    readonly type: "string";
                };
                readonly sha256: {
                    readonly type: "string";
                    readonly required: true;
                };
                readonly bytes: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly label: {
                    readonly type: "string";
                    readonly required: true;
                };
            };
            readonly additionalProperties: false;
        };
    };
    readonly additionalProperties: false;
};
/** Schema-evaluation result schema used by verify reports and tool outputs. */
export declare const SCHEMA_EVALUATION_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly passed: {
            readonly type: "boolean";
            readonly required: true;
        };
        readonly score: {
            readonly oneOf: readonly [{
                readonly type: "number";
            }, {
                readonly type: "null";
            }];
            readonly required: true;
        };
        readonly passedChecks: {
            readonly type: "number";
            readonly required: true;
        };
        readonly totalChecks: {
            readonly type: "number";
            readonly required: true;
        };
        readonly checks: {
            readonly type: "array";
            readonly required: true;
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly check: {
                        readonly type: "string";
                        readonly enum: readonly ["column-present", "extra-column", "type", "not-null", "unique", "range", "pattern", "enum"];
                        readonly required: true;
                    };
                    readonly column: {
                        readonly type: "string";
                    };
                    readonly passed: {
                        readonly type: "boolean";
                        readonly required: true;
                    };
                    readonly checkedCount: {
                        readonly type: "number";
                        readonly required: true;
                    };
                    readonly failedCount: {
                        readonly type: "number";
                        readonly required: true;
                    };
                    readonly score: {
                        readonly type: "number";
                        readonly required: true;
                    };
                    readonly note: {
                        readonly type: "string";
                    };
                    readonly evidence: {
                        readonly type: "array";
                        readonly required: true;
                        readonly items: {
                            readonly type: "object";
                            readonly properties: {
                                readonly rowIndex: {
                                    readonly type: "number";
                                    readonly required: true;
                                };
                                readonly values: {
                                    readonly type: "json";
                                    readonly required: true;
                                };
                            };
                            readonly additionalProperties: false;
                        };
                    };
                };
                readonly additionalProperties: false;
            };
        };
    };
    readonly additionalProperties: false;
};
/** One column card's schema. */
export declare const COLUMN_PROFILE_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly name: {
            readonly type: "string";
            readonly required: true;
        };
        readonly inferredType: {
            readonly type: "string";
            readonly enum: readonly ["number", "date", "boolean", "string", "empty", "mixed"];
            readonly required: true;
        };
        readonly missing: {
            readonly type: "number";
            readonly required: true;
        };
        readonly missingRate: {
            readonly type: "number";
            readonly required: true;
        };
        readonly unique: {
            readonly type: "number";
            readonly required: true;
        };
        readonly numeric: {
            readonly type: "object";
            readonly properties: {
                readonly count: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly distinct: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly min: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly max: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly mean: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly median: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly p25: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly p75: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly outliers: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly sum: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly stddev: {
                    readonly type: "number";
                    readonly required: true;
                };
            };
            readonly additionalProperties: false;
        };
        readonly date: {
            readonly type: "object";
            readonly properties: {
                readonly count: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly min: {
                    readonly type: "string";
                    readonly required: true;
                };
                readonly max: {
                    readonly type: "string";
                    readonly required: true;
                };
                readonly formats: {
                    readonly type: "json";
                    readonly required: true;
                };
            };
            readonly additionalProperties: false;
        };
        readonly string: {
            readonly type: "object";
            readonly properties: {
                readonly count: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly minLength: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly maxLength: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly whitespaceCells: {
                    readonly type: "number";
                    readonly required: true;
                };
            };
            readonly additionalProperties: false;
        };
        readonly suspectedMissing: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly value: {
                        readonly type: "string";
                        readonly required: true;
                    };
                    readonly count: {
                        readonly type: "number";
                        readonly required: true;
                    };
                };
                readonly additionalProperties: false;
            };
        };
        readonly topValues: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly value: {
                        readonly type: "string";
                        readonly required: true;
                    };
                    readonly count: {
                        readonly type: "number";
                        readonly required: true;
                    };
                };
                readonly additionalProperties: false;
            };
        };
        readonly notes: {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
            };
            readonly required: true;
        };
    };
    readonly additionalProperties: false;
};
/** The full profile report's schema. */
export declare const PROFILE_REPORT_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly schemaVersion: {
            readonly type: "number";
            readonly required: true;
        };
        readonly dataset: {
            readonly type: "string";
            readonly required: true;
        };
        readonly workspace: {
            readonly type: "string";
        };
        readonly rowCount: {
            readonly type: "number";
            readonly required: true;
        };
        readonly sampled: {
            readonly type: "boolean";
            readonly required: true;
        };
        readonly profiledRows: {
            readonly type: "number";
            readonly required: true;
        };
        readonly columnCount: {
            readonly type: "number";
            readonly required: true;
        };
        readonly duplicateRows: {
            readonly type: "number";
            readonly required: true;
        };
        readonly duplicateRate: {
            readonly type: "number";
            readonly required: true;
        };
        readonly duplicateSampleRowIndexes: {
            readonly type: "array";
            readonly items: {
                readonly type: "number";
            };
            readonly required: true;
        };
        readonly scorecard: {
            readonly type: "object";
            readonly properties: {
                readonly overall: {
                    readonly oneOf: readonly [{
                        readonly type: "number";
                    }, {
                        readonly type: "null";
                    }];
                    readonly required: true;
                };
                readonly weightedOverall: {
                    readonly oneOf: readonly [{
                        readonly type: "number";
                    }, {
                        readonly type: "null";
                    }];
                    readonly required: true;
                };
                readonly dimensions: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "object";
                        readonly properties: {
                            readonly name: {
                                readonly type: "string";
                                readonly enum: readonly ["completeness", "uniqueness", "validity", "consistency", "timeliness", "accuracy"];
                                readonly required: true;
                            };
                            readonly score: {
                                readonly oneOf: readonly [{
                                    readonly type: "number";
                                }, {
                                    readonly type: "null";
                                }];
                                readonly required: true;
                            };
                            readonly note: {
                                readonly type: "string";
                                readonly required: true;
                            };
                        };
                        readonly additionalProperties: false;
                    };
                    readonly required: true;
                };
            };
            readonly additionalProperties: false;
            readonly required: true;
        };
        readonly encoding: {
            readonly type: "object";
            readonly properties: {
                readonly bom: {
                    readonly oneOf: readonly [{
                        readonly type: "string";
                    }, {
                        readonly type: "null";
                    }];
                    readonly required: true;
                };
                readonly validUtf8: {
                    readonly type: "boolean";
                    readonly required: true;
                };
                readonly sourceEncoding: {
                    readonly type: "string";
                    readonly enum: readonly ["utf-8", "gbk"];
                    readonly required: true;
                };
            };
            readonly additionalProperties: false;
        };
        readonly source: {
            readonly type: "object";
            readonly properties: {
                readonly sha256: {
                    readonly type: "string";
                    readonly required: true;
                };
                readonly bytes: {
                    readonly type: "number";
                    readonly required: true;
                };
                readonly format: {
                    readonly type: "string";
                    readonly enum: readonly ["csv", "tsv", "json", "jsonl", "xlsx", "xls", "ods"];
                    readonly required: true;
                };
                readonly extension: {
                    readonly type: "string";
                    readonly required: true;
                };
                readonly compressed: {
                    readonly type: "boolean";
                    readonly required: true;
                };
                readonly conversion: {
                    readonly type: "object";
                    readonly properties: {
                        readonly format: {
                            readonly type: "string";
                            readonly enum: readonly ["csv"];
                            readonly required: true;
                        };
                        readonly sheet: {
                            readonly type: "string";
                        };
                        readonly sha256: {
                            readonly type: "string";
                            readonly required: true;
                        };
                        readonly bytes: {
                            readonly type: "number";
                            readonly required: true;
                        };
                        readonly label: {
                            readonly type: "string";
                            readonly required: true;
                        };
                    };
                    readonly additionalProperties: false;
                };
            };
            readonly additionalProperties: false;
        };
        readonly schemaSha256: {
            readonly type: "string";
        };
        readonly generatedAt: {
            readonly type: "number";
            readonly required: true;
        };
        readonly reportKey: {
            readonly type: "string";
        };
        readonly columns: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly name: {
                        readonly type: "string";
                        readonly required: true;
                    };
                    readonly inferredType: {
                        readonly type: "string";
                        readonly enum: readonly ["number", "date", "boolean", "string", "empty", "mixed"];
                        readonly required: true;
                    };
                    readonly missing: {
                        readonly type: "number";
                        readonly required: true;
                    };
                    readonly missingRate: {
                        readonly type: "number";
                        readonly required: true;
                    };
                    readonly unique: {
                        readonly type: "number";
                        readonly required: true;
                    };
                    readonly numeric: {
                        readonly type: "object";
                        readonly properties: {
                            readonly count: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly distinct: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly min: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly max: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly mean: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly median: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly p25: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly p75: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly outliers: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly sum: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly stddev: {
                                readonly type: "number";
                                readonly required: true;
                            };
                        };
                        readonly additionalProperties: false;
                    };
                    readonly date: {
                        readonly type: "object";
                        readonly properties: {
                            readonly count: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly min: {
                                readonly type: "string";
                                readonly required: true;
                            };
                            readonly max: {
                                readonly type: "string";
                                readonly required: true;
                            };
                            readonly formats: {
                                readonly type: "json";
                                readonly required: true;
                            };
                        };
                        readonly additionalProperties: false;
                    };
                    readonly string: {
                        readonly type: "object";
                        readonly properties: {
                            readonly count: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly minLength: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly maxLength: {
                                readonly type: "number";
                                readonly required: true;
                            };
                            readonly whitespaceCells: {
                                readonly type: "number";
                                readonly required: true;
                            };
                        };
                        readonly additionalProperties: false;
                    };
                    readonly suspectedMissing: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "object";
                            readonly properties: {
                                readonly value: {
                                    readonly type: "string";
                                    readonly required: true;
                                };
                                readonly count: {
                                    readonly type: "number";
                                    readonly required: true;
                                };
                            };
                            readonly additionalProperties: false;
                        };
                    };
                    readonly topValues: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "object";
                            readonly properties: {
                                readonly value: {
                                    readonly type: "string";
                                    readonly required: true;
                                };
                                readonly count: {
                                    readonly type: "number";
                                    readonly required: true;
                                };
                            };
                            readonly additionalProperties: false;
                        };
                    };
                    readonly notes: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "string";
                        };
                        readonly required: true;
                    };
                };
                readonly additionalProperties: false;
            };
            readonly required: true;
        };
    };
    readonly additionalProperties: false;
};
//# sourceMappingURL=profile-report-schema.d.ts.map