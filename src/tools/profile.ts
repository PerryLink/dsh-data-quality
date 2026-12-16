/**
 * The `data_profile` model tool: deterministic dataset profiling through
 * `ctx.dataQuality.profileDataset` — never model arithmetic.
 * @module dsh-data-quality/tools/profile
 */

import { defineTool } from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import type { DataQualityService } from '../service.ts'
import { renderProfileText, type ProfileReport } from '../profile.ts'
import type { TableSchema } from '../schema.ts'
import { PROFILE_REPORT_SCHEMA } from './profile-report-schema.ts'
import { SHEET_PARAM_DESCRIPTION, TABLE_SCHEMA_PARAM } from './schema-dsl.ts'
import { profilePresentationMeta, presentationJson } from '../presentation.ts'
import { workspaceOf } from './shared.ts'

/**
 * Build the `data_profile` tool definition against a mounted service.
 * @param service - the mounted ctx.dataQuality implementation.
 * @param ctx - plugin context (optional working-directory lookup).
 * @returns the tool definition to register.
 */
export function defineProfileTool(service: DataQualityService, ctx: Context) {
  return defineTool({
    name: 'data_profile',
    description: [
      'Profile a workspace dataset (CSV/TSV/JSON/JSONL, optionally gzip-compressed; Office workbooks when ctx.officeKit is mounted) with deterministic TypeScript computation (no mental math).',
      'Returns row/column counts, inferred column types, missing rates, unique counts, numeric distribution (count/distinct/min/max/mean/median/p25/p75/sum/stddev), IQR outlier counts, date range/format counts, string length/whitespace summaries, placeholder-value suspicions, mixed-type notes, sha256 duplicate-row detection, source identity (sha256/bytes/format), and a weighted DAMA six-dimension scorecard.',
      'Pass industryPreset (retail/saas/fund/real-estate/e-commerce/healthcare/logistics/manufacturing/energy), or a custom schema/schemaPath (a table contract with types and constraints), to make the scorecard accuracy dimension determinable. Column cards cover every row by default; pass sample for a deterministic systematic sample on large files. Datasets above the configured row/size caps are rejected — use sample or raise the caps. For Office workbooks, pass sheet when the workbook has multiple sheets. The full report persists to the data_quality storage domain (reportKey in the result).',
      'Paths resolve in the current local-host session workspace only; remote execution hosts are not supported.',
    ].join('\n'),
    parameters: {
      path: { type: 'string', required: true, description: 'Workspace-relative dataset path (.csv/.tsv/.json/.jsonl, optionally .gz; .xls/.xlsx/.ods with ctx.officeKit).' },
      sample: { type: 'number', description: 'Optional systematic sample size (every ceil(N/sample)-th row) for the column cards; row counts stay exact.' },
      industryPreset: { type: 'string', enum: ['retail', 'saas', 'fund', 'real-estate', 'e-commerce', 'healthcare', 'logistics', 'manufacturing', 'energy'], description: 'Optional industry preset id; its expected columns feed the scorecard accuracy dimension.' },
      schema: TABLE_SCHEMA_PARAM,
      schemaPath: { type: 'string', description: 'Optional workspace-relative path to a JSON table-schema file (mutually exclusive with schema and industryPreset).' },
      sheet: { type: 'string', description: SHEET_PARAM_DESCRIPTION },
    },
    output: {
      schema: PROFILE_REPORT_SCHEMA,
      render: (_args, value) => [{ type: 'text', text: renderProfileText(value as unknown as ProfileReport) }],
      presentationMeta: (_args, value) => presentationJson(profilePresentationMeta(value as unknown as ProfileReport)),
    },
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      return service.profileDataset({
        dataset: args.path,
        sample: args.sample,
        ...(args.industryPreset !== undefined ? { industryPreset: args.industryPreset } : {}),
        ...(args.schema !== undefined ? { schema: args.schema as unknown as TableSchema } : {}),
        ...(args.schemaPath !== undefined ? { schemaPath: args.schemaPath } : {}),
        ...(args.sheet !== undefined ? { sheet: args.sheet } : {}),
        workspace: workspaceOf(exec, ctx),
        session: exec.agent?.session,
        signal: exec.signal,
      })
    },
  })
}
