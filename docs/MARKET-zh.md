# 数据质量（`dsh-data-quality`）

面向 DeepSeek Harness（DSH）的确定性数据质量插件——让模型不再心算表格数据。所有画像、去重、schema 契约核查与六维 DAMA 计分均在宿主进程内以纯 TypeScript 执行，提供 `data_profile`、`data_clean`、`data_verify`、`data_report` 四个工具、`/data-quality` 命令、`data-quality-workflow` 技能、`ctx.dataQuality` 跨插件服务与离线 HTML 报告导出。

![dsh-data-quality 工具结果卡片截图](assets/dsh-data-quality-tool-card-2026-12-13.png)

## 核心能力

- **确定性六维 DAMA 计分卡**：精确计算完整性、唯一性、有效性、一致性、时效性与准确性（未提供 schema 契约时如实标注未判定，不虚构分值）。
- **多格式数据接入**：原生支持 CSV、TSV、JSON、JSONL 及其 `.gz` 压缩文件；配合 `ctx.officeKit` 时可直接读取 `.xlsx` 工作簿。
- **跨插件引用校验与报告比对**：通过 `ctx.dataQuality` 暴露 `verifyCitations`、`verifyCitationsIn` 与 `compareReports`，验证正文统计数字是否与底层数据一致并追踪清洗前后变化。
- **可追溯离线报告与 Web 卡片**：每个问题保留受 `evidenceRowLimit` 约束的原始行证据，支持离线 HTML 报告与 Web UI 结构化工具卡片。

## 装完后第一句试试

> 输入 `/data-quality` 对 `./data/sales.csv` 运行 `data_profile`，生成六维 DAMA 计分卡并列出重复行与类型异常样本。

## 安全边界与权限

- **声明权限**：`filesystem:read`、`filesystem:write`、`session:read`、`session:write`、`native-code:none`。
- **路径与规模护栏**：读写严格限制在 `workspaceRoot` 与 `allowedExtensions` 内，超过 `maxFileSizeMB`（默认 `50`）或 `maxRows`（默认 `200000`）的文件会提前拒绝。
- **默认不覆盖源文件**：`data_clean` 默认输出到新路径，保留原始数据文件以便后续对比。
