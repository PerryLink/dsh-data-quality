# Compatibility

Declared compatibility for this plugin, quoted from `package.json`; the
five-language READMEs carry the user-facing summary.

## Host (`@deepseek-ai/dsh`) and Node

- `engines.dsh`: `>=0.2.2-0 <0.4.0-0`
- `engines.node`: `^24.22.3 || >=26.13.1`
- `peerDependencies` for DSH packages (grouped by identical range):
  - `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0 || >=0.1.6-0 <0.2.0 || >=0.1.7-0 <0.2.0 || >=0.2.0-0 <0.4.0-0 || >=0.2.1-0 <0.4.0-0 || >=0.2.2-0 <0.4.0-0 || >=0.2.3-0 <0.4.0-0 || >=0.3.0-0 <0.4.0-0` — `@deepseek-ai/dsh-error`, `@deepseek-ai/dsh-session`, `@deepseek-ai/dsh-storage`, `@deepseek-ai/dsh-storage-domain`, `@deepseek-ai/dsh-storage-json`, `@deepseek-ai/dsh-tools`, `@deepseek-ai/dsh-util-values`
- Other peers (not DSH releases): `@deepseek-ai/cordis` `^4.0.5 || ~4.2.0-alpha.3`, `@deepseek-ai/schemastery` `^3.18.5-alpha.1 || ~3.20.0-alpha.3`
- `@deepseek-ai/dsh-error` is a runtime import (structured `HarnessError` codes). The optional command, skill, working-directory, fs, sandbox-policy, Office, React and test-only packages are devDependencies; the plugin looks those services up optionally at call time.

## Client / host shape

- `dsh.client.platform`: `web`; the package exports `./client` → `lib/client.js`.
- `dsh.client.inject`: `@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-renderer`, `@deepseek-ai/dsh-client-ui-conversation`, `@deepseek-ai/dsh-client-ui-tool`.
- The browser half registers four keyed `tool.call.toolview` cards and one `data-quality` locale namespace. It reads only `tool/result.meta` and never performs host I/O.
- A host-only composition still mounts: the client module is absent from headless/SDK profiles.

## Optional services

- `ctx.workingDirectory` changes tool workspace resolution from the immutable session header to the current session directory (worktree moves are honored).
- `ctx.fs` + `ctx.sandboxPolicy` make clean/HTML writes atomic through the provider and respect the session's read-only policy; without `ctx.fs` the writer uses a local temp-file + rename fallback. Writes are local-host only.
- `ctx.officeKit` enables `.xls` / `.xlsx` / `.ods` inputs by converting them to CSV. Without it those extensions fail with `OFFICE_UNAVAILABLE`; multi-sheet workbooks need an explicit `sheet`.
- `ctx.commands` enables `/data-quality`; `ctx.skills` enables the bundled `data-quality-workflow` skill.
- `ctx.workingDirectory`, `ctx.fs`, `ctx.officeKit`, `ctx.commands`, and `ctx.skills` are all optional: the plugin mounts and its four tools work without them.

## Upgrade policy

- Minor follows the host: this plugin minor tracks the DSH minor line it targets.
- Patch = fixes: patch releases fix bugs/docs and never change the declared host ranges.
- Widening or narrowing a host range ships as a plugin minor.

## Verification

- `pnpm install`
- `pnpm run check` — aggregate gate, declared in `package.json`.
- `pnpm test` — `vitest run`.
- `pnpm run build` then `pnpm run verify:artifacts` — syntax-checks and imports both `lib/index.js` and `lib/client.js`.
- The compat workflow installs the packed tarball into scratch profiles on `0.2.2-rc.5` (floor) and `0.3.0-rc.3` (current 0.3 line). The source/test suite runs against the rc.3 devDependencies and the Cordis 4.2.0 kernel.
- Manual rc.3 smoke (2026-12-16): the packed tarball installed into a temporary `DSH_HOME` profile beside `@deepseek-ai/dsh-base` / `@deepseek-ai/dsh-headless` `0.3.0-rc.3`; `--dump-config` showed the `dsh-data-quality` row and all 11 config keys; the local checkout CLI's headless run reached the expected keyless `MISSING_CREDENTIAL` abort. A local attempt to install the `0.2.2-rc.5` floor with the 0.3.0 CLI was correctly refused by the host's compatibility guard; the CI matrix remains the floor evidence.

## Known limitations

- This upgrade pass did not install the plugin into a live Web profile; the client card registration, SSR rendering, and missing/legacy metadata fallback are covered by tests, but there is no fresh visual capture.
- The plugin reads and writes local-host workspace files. Remote execution-host support is not implemented in this pass; such sessions are not a verified configuration.
- Office conversion depends on the host profile's Office engine; correctness of third-party spreadsheets (formulas, date systems, hidden sheets) follows OfficeKit/LibreOffice, not this plugin's parser.
- The Web card is a summary projection; complete evidence remains in the tool text, the persisted report, and the offline HTML export.
