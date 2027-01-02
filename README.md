# dsh-data-quality

> 让模型不再心算数据——一份工作区数据进去，拿回可回查的画像、清洗、核查、schema 契约与报告。

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)

```sh
dsh plugin --profile web add dsh-data-quality
```

> 社区插件，与 DeepSeek 官方无关。唯一上游仓库：[PerryLink/dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)（[Gitee 镜像](https://gitee.com/perrylink/dsh-data-quality)）。

![dsh-data-quality 真实工具结果卡片：DeepSeek Harness Web UI 中 data_profile 展开后的参数与六维 DAMA 计分卡输出](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

*历史真实截图（2026-12-13，DSH `dsh-v0.3.0-rc.1`）：对仓内 `fixtures/dirty-fund-holdings.csv` 执行 `data_profile` 的真实输出，展示 10 行 × 6 列、重复率 10.0%、混合类型提示与六维 DAMA 计分卡（完整性 96.7%、唯一性 90.0%、有效性 91.4%、一致性 87.9%、时效性 100.0%、综合 93.2%）。*

<!-- automd:npm-downloads -->
> npm 累计下载量：**18,909**（2026-08-19 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-08-19:2026-12-21/dsh-data-quality)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 输入 `/data-quality` 对 `./data/sales.csv` 运行 `data_profile`，生成六维 DAMA 计分卡并列出重复行与类型异常样本。

## 简介

`dsh-data-quality` 是面向 DeepSeek Harness 的确定性数据质量插件。所有统计、去重、schema 契约核查与六维 DAMA 计分均在宿主进程内以纯 TypeScript 完成，避免模型心算表格数据，并提供 4 个专用工具、`/data-quality` 命令、`data-quality-workflow` 技能、`ctx.dataQuality` 服务接口与离线 HTML 报告导出。

## 快速上手

1. 安装插件到目标 profile：

```sh
dsh plugin --profile web add dsh-data-quality
```

2. 重启对应的 DSH profile。
3. 在会话中直接试一句：`/data-quality 对 ./data/sales.csv 运行 data_profile 生成六维 DAMA 计分卡并指出异常行`，随后可按需继续执行 `data_clean`、`data_verify` 或 `data_report`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **确定性六维 DAMA 计分卡**：纯 TypeScript 精确计算完整性（completeness）、唯一性（uniqueness）、有效性（validity）、一致性（consistency）、时效性（timeliness）与准确性（accuracy，未提供 schema 契约时如实标注未判定）。
- **多格式数据接入**：原生支持 CSV、TSV、JSON、JSONL 及其 `.gz` 压缩文件；若环境已装配 `ctx.officeKit`，还可直接读取 Office 工作簿。
- **引用核查与报告比对服务**：通过 `ctx.dataQuality` 暴露 `verifyCitations` / `verifyCitationsIn` 与 `compareReports`，验证文本引用数字是否与底层数据一致并追踪清洗前后质量变化。
- **可追溯离线报告与 Web 卡片**：`data_report` 可输出带证据行样本的离线 HTML 报告，并在 Web UI 中提供结构化工具卡片视图。

## 工作原理

![dsh-data-quality 工作流：工作区数据进入纯 TypeScript 引擎，依次完成画像、清洗、schema 核查与离线报告生成，并通过 ctx.dataQuality 提供跨插件服务](docs/assets/dsh-data-quality-flow-v5-light.svg)

插件在 `workspaceRoot` 与 `allowedExtensions` 边界内流式解析数据文件，执行确定性指标统计与规则校验，所有问题均附带受 `evidenceRowLimit` 约束的原始行证据，报告按需持久化至会话或本地目录。

## 命令、工具与界面

| 入口 | 类型 | 作用说明 |
|---|---|---|
| `data_profile` | 工具 | 生成字段画像、类型分布、重复行与六维 DAMA 计分卡 |
| `data_clean` | 工具 | 按显式规则执行确定性清洗并产出新数据文件 |
| `data_verify` | 工具 | 按 schema 契约与质量门禁核查数据合规性 |
| `data_report` | 工具 | 汇总画像与核查结果，生成可回查 Markdown / 离线 HTML 报告 |
| `/data-quality` | 斜杠命令 | 快速触发数据质量检查与报告查看 |
| `data-quality-workflow` | 技能 | 引导模型按「画像 → 核查 → 清洗 → 复核」标准流程执行 |

## 配置

以下列出最常用的 7 个核心配置键；全部 11 个配置键、类型与默认值见 [docs/configuration.md](docs/configuration.md)。

| 配置键 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `enabled` | `boolean` | `true` | 是否启用数据质量工具、命令与服务 |
| `maxRows` | `number` | `200000` | 单次解析允许处理的最大行数上限 |
| `maxFileSizeMB` | `number` | `50` | 允许读取的单文件体积上限（MB） |
| `evidenceRowLimit` | `number` | `20` | 每类异常问题在报告中附带的最大证据行数量 |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | 允许读取的文件扩展名白名单 |
| `workspaceRoot` | `string` | `""` | 限制数据读写的根目录（默认跟随当前工作区） |
| `storeReports` | `boolean` | `true` | 是否将生成的质量报告持久化以便后续 `compareReports` 比对 |

## 安全边界、权限与已知限制

- **声明权限**：`filesystem:read`、`filesystem:write`、`session:read`、`session:write`、`native-code:none`。
- **路径与规模边界**：文件读取严格限制在 `workspaceRoot` 与 `allowedExtensions` 内，超过 `maxFileSizeMB` 或 `maxRows` 的文件会提前拒绝对话以防内存溢出。
- **准确性维度前提**：在未提供显式 schema 契约或真值参照时，DAMA 六维中的 `accuracy` 维度会保持未判定状态，不会虚构分值。

## 兼容性

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已对齐 `0.4.1-alpha.1` PTC 默认模式：只读 `data_profile` / `data_verify` / `data_report` 标注 `isConcurrencySafe`）· Node `^24.22.3 || >=26.13.1` · 协议 `harness-profile` · 许可证 `Apache-2.0` · 最近核验 `dsh-v0.4.1-alpha.1`（2026-12-29）
<!-- /automd:compat -->

## 扩展与进阶

- **跨插件引用校验**：报告撰写或研报分析插件可直接注入 `ctx.dataQuality`，在输出前调用 `verifyCitationsIn` 自动核验正文中的统计数字。
- **Office 工作簿联动**：搭配 `ctx.officeKit` 服务时，无需手工导出 CSV 即可直接对 `.xlsx` 工作表执行画像与门禁核查。

## FAQ

**Q：为什么 `data_profile` 结果里的 `accuracy` 显示未判定？**
准确性需要对照外部 schema 契约或业务规则校验；传入契约后调用 `data_verify` 即可计算该维度得分。

**Q：`data_clean` 会直接覆盖原始数据文件吗？**
默认输出到新的清洗目标路径并保留原始文件，便于通过 `compareReports` 对比清洗前后的指标变化。

## 生态与互操作

`dsh-data-quality` 是 PerryLink DSH 插件家族成员，可与 `dsh-office-kit`、`dsh-param-repair` 等数据与文档插件协同工作。完整 99 个插件目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```sh
pnpm install
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
<!-- /automd:footer -->
