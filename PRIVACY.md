# Privacy

`dsh-data-quality` is a local DeepSeek Harness plugin.

- It reads only the workspace files, configuration and tool inputs needed for its documented features, plus optional workspace schemas and the durable tool-result presentation metadata used by the Web cards.
- It does not add telemetry, analytics, advertising or a hosted account, and it sends no data to PerryLink.
- The plugin itself performs no network access. Optional services it uses (for example the host's OfficeKit conversion for xlsx/xls/ods inputs) are controlled by the user's own DSH configuration and are documented in the README; the plugin sends no data to PerryLink.
- It writes no data outside the DSH profile, the workspace, and the host's own session/log storage. The host controls that storage and its retention. Explicit output paths (cleaned datasets or exported report HTML) stay inside the session workspace.
- Removing the package removes its code; it does not delete host logs, workspace files or documents you already created.

This statement covers the npm package, not the DSH host or any other plugin in the profile.
