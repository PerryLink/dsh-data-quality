/**
 * Optional human-facing `/data-quality` command. Mounted through
 * `ctx.inject(['commands'], ...)`, so a profile without the command service is
 * unaffected. It works host-side against the workspace and never creates a
 * model message: list/latest reports, show a summary, export offline HTML, or
 * compare two profile reports.
 * @module dsh-data-quality/commands
 */

import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-commands'
import type {} from '@deepseek-ai/dsh-working-directory'
import type { DataQualityService } from './service.ts'
import { REPORT_KINDS, type ReportKind, type StoredReport } from './store.ts'
import { DataQualityError } from './errors.ts'

const USAGE = [
  'Usage: /data-quality <command>',
  '  list [kind]           list recent reports (current workspace; kinds: profile/clean/clean-diff/verify/citations)',
  '  latest [kind]         show the most recent report (or latest of one kind)',
  '  show <key>            show the summary for one report key',
  '  html <key> [path]     write an offline HTML report (default path data-quality/<key>.html)',
  '  diff <before> <after> compare two profile reports (row/schema/scorecard drift)',
].join('\n')

/** Resolve the current workspace for a command agent, if the host can provide it. */
function workspaceForCommand(ctx: Context, agent: Agent): string | undefined {
  const workingDirectory = ctx.get('workingDirectory')
  let current: string | undefined
  try {
    current = workingDirectory?.get(agent.session)
  } catch {
    current = undefined
  }
  const cwd = current !== undefined && current.trim() !== '' ? current : agent.session.header.cwd
  return cwd === undefined ? undefined : cwd
}

function formatCounts(report: Record<string, unknown>): string {
  const ruleResults = Array.isArray(report.rules) ? report.rules as Array<{ passed?: boolean }> : []
  const failedRules = ruleResults.filter((rule) => rule.passed === false).length
  const expectations = Array.isArray(report.expectations) ? report.expectations as Array<{ passed?: boolean }> : []
  const failedExpectations = expectations.filter((expectation) => expectation.passed === false).length
  const schema = report.schema as { passed?: boolean; passedChecks?: number; totalChecks?: number } | undefined
  const parts = [
    `passed=${String(report.passed)}`,
    `rules=${ruleResults.length}${failedRules > 0 ? ` (${failedRules} failed)` : ''}`,
    `expectations=${expectations.length}${failedExpectations > 0 ? ` (${failedExpectations} failed)` : ''}`,
  ]
  if (schema !== undefined) parts.push(`schema=${schema.passed === true ? 'PASS' : 'FAIL'} ${schema.passedChecks ?? '?'}/${schema.totalChecks ?? '?'}`)
  return parts.join(' · ')
}

/** A compact one-report summary for command output. */
function describeReport(record: StoredReport, full: boolean): string {
  const report = record.report
  const head = `${record.key} [${record.kind}] ${record.dataset}` +
    (record.workspace === undefined ? '' : ` in ${record.workspace}`) +
    ` @ ${new Date(record.at).toISOString()}`
  if (!full) return head
  if (record.kind === 'profile') {
    const scorecard = report.scorecard as { overall?: number | null; weightedOverall?: number | null } | undefined
    const score = scorecard?.weightedOverall ?? scorecard?.overall ?? null
    return `${head}\n  rows=${String(report.rowCount)} columns=${String(report.columnCount)} duplicates=${String(report.duplicateRows)} scorecard=${score === null || score === undefined ? 'undetermined' : `${(Number(score) * 100).toFixed(1)}%`}` +
      (typeof report.schemaSha256 === 'string' ? ` schema=${report.schemaSha256.slice(0, 12)}…` : '')
  }
  if (record.kind === 'verify') return `${head}\n  ${formatCounts(report)}`
  if (record.kind === 'clean') {
    return `${head}\n  rows ${String(report.inputRows)} -> ${String(report.outputRows)}` +
      (typeof report.outputPath === 'string' ? ` · output ${report.outputPath}` : '') +
      (report.replaced === true ? ' (replaced)' : '')
  }
  if (record.kind === 'citations') {
    return `${head}\n  checked=${String(report.checked)} verified=${String(report.verified)} mismatch=${String(report.mismatched)} notFound=${String(report.notFound)} unverifiable=${String(report.unverifiable)}`
  }
  if (record.kind === 'clean-diff') {
    const before = report.before as { rowCount?: number } | undefined
    const after = report.after as { rowCount?: number } | undefined
    return `${head}\n  rows ${String(before?.rowCount ?? '?')} -> ${String(after?.rowCount ?? '?')}`
  }
  return head
}

function parseKind(token: string | undefined): ReportKind | undefined {
  if (token === undefined) return undefined
  if (!REPORT_KINDS.includes(token as ReportKind)) {
    throw new DataQualityError('REPORT_QUERY_INVALID', `unknown report kind ${JSON.stringify(token)}; expected one of ${REPORT_KINDS.join(', ')}`)
  }
  return token as ReportKind
}

/** List recent reports, optionally one kind, newest first. */
async function recentReports(service: DataQualityService, kind: ReportKind | undefined, workspace: string | undefined, limit = 20): Promise<StoredReport[]> {
  if (kind !== undefined) {
    return service.listReports(kind, {
      ...(workspace === undefined ? {} : { workspace }),
      order: 'desc',
      limit,
    })
  }
  const groups = await Promise.all(REPORT_KINDS.map((entry) => service.listReports(entry, {
    ...(workspace === undefined ? {} : { workspace }),
    order: 'desc',
    limit,
  })))
  return groups.flat()
    .sort((left, right) => right.at - left.at || (right.sequence ?? 0) - (left.sequence ?? 0) || (left.key < right.key ? 1 : left.key > right.key ? -1 : 0))
    .slice(0, limit)
}

/**
 * Register the optional command on a context that already provides `commands`.
 * @param ctx - the command-service context.
 * @param service - the mounted data-quality service.
 */
export function registerDataQualityCommand(ctx: Context, service: DataQualityService): void {
  const commands = ctx.get('commands')
  if (commands === undefined) return
  ctx.effect(() => commands.register({
    name: 'data-quality',
    description: 'List, inspect, export, or compare persisted data-quality reports for this workspace',
    input: { hint: 'list [kind] | latest [kind] | show <key> | html <key> [path] | diff <before> <after>' },
    async handler(invocation) {
      const [command, ...rest] = invocation.rawInput.trim().split(/\s+/u)
      const workspace = workspaceForCommand(ctx, invocation.agent)
      try {
        if (command === undefined || command === '' || command === 'help') return { kind: 'success', text: USAGE }
        if (command === 'list') {
          const kind = parseKind(rest[0])
          const reports = await recentReports(service, kind, workspace)
          if (reports.length === 0) return { kind: 'success', text: 'No persisted data-quality reports for this workspace.' }
          return { kind: 'success', text: reports.map((record) => describeReport(record, false)).join('\n') }
        }
        if (command === 'latest') {
          const kind = parseKind(rest[0])
          const reports = await recentReports(service, kind, workspace, 1)
          const latest = reports[0]
          return { kind: 'success', text: latest === undefined ? 'No persisted data-quality reports for this workspace.' : describeReport(latest, true) }
        }
        if (command === 'show') {
          const key = rest[0]
          if (key === undefined) return { kind: 'error', text: 'Usage: /data-quality show <reportKey>' }
          return { kind: 'success', text: describeReport(await service.getReport(key), true) }
        }
        if (command === 'html') {
          const key = rest[0]
          if (key === undefined) return { kind: 'error', text: 'Usage: /data-quality html <reportKey> [outputPath]' }
          if (workspace === undefined) return { kind: 'error', text: 'session workspace is unset' }
          const outputPath = rest[1] ?? `data-quality/${key}.html`
          const exported = await service.exportReportHtml(key, {
            workspace,
            outputPath,
            session: invocation.agent.session,
            actor: invocation,
            signal: invocation.signal,
          })
          return { kind: 'success', text: `Wrote ${exported.path} (${exported.bytes} bytes${exported.replaced ? ', replaced existing file' : ''})` }
        }
        if (command === 'diff') {
          const [beforeKey, afterKey] = rest
          if (beforeKey === undefined || afterKey === undefined) return { kind: 'error', text: 'Usage: /data-quality diff <beforeKey> <afterKey>' }
          const comparison = await service.compareReports(beforeKey, afterKey)
          const dims = comparison.scorecard.dimensions
            .filter((dimension) => dimension.delta !== null && dimension.delta !== 0)
            .map((dimension) => `${dimension.name}: ${dimension.before === null ? '—' : `${(dimension.before * 100).toFixed(1)}%`} -> ${dimension.after === null ? '—' : `${(dimension.after * 100).toFixed(1)}%`} (${dimension.delta !== null && dimension.delta > 0 ? '+' : ''}${dimension.delta === null ? '—' : `${(dimension.delta * 100).toFixed(1)}%`})`)
            .join('; ')
          const lines = [
            `${comparison.beforeReportKey} -> ${comparison.afterReportKey}`,
            `rows ${comparison.rowCountDelta >= 0 ? '+' : ''}${comparison.rowCountDelta} · columns ${comparison.columnCountDelta >= 0 ? '+' : ''}${comparison.columnCountDelta} · duplicate rows ${comparison.duplicateRowsDelta >= 0 ? '+' : ''}${comparison.duplicateRowsDelta}`,
            `added columns: ${comparison.addedColumns.length === 0 ? 'none' : comparison.addedColumns.join(', ')}`,
            `removed columns: ${comparison.removedColumns.length === 0 ? 'none' : comparison.removedColumns.join(', ')}`,
            `type changes: ${comparison.typeChanges.length === 0 ? 'none' : comparison.typeChanges.map((entry) => `${entry.column} ${entry.before}->${entry.after}`).join(', ')}`,
            ...(dims.length === 0 ? [] : [`scorecard changes: ${dims}`]),
          ]
          return { kind: 'success', text: lines.join('\n') }
        }
        return { kind: 'error', text: `Unknown subcommand ${JSON.stringify(command)}.\n${USAGE}` }
      } catch (error) {
        return { kind: 'error', text: error instanceof Error ? error.message : String(error) }
      }
    },
  }), 'data-quality: command')
}
