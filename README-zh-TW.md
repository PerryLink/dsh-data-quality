# dsh-data-quality

> 讓模型不再心算資料——一份工作區資料進去，拿回可回查的畫像、清洗、核查、schema 契約與報告。

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-data-quality
```

![dsh-data-quality 工具結果卡片截圖](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

### 裝完後第一句試試

> 輸入 `/data-quality` 對 `./data/sales.csv` 執行 `data_profile`，產生六維 DAMA 計分卡並列出重複列與型別異常樣本。

## 簡介

`dsh-data-quality` 是面向 DeepSeek Harness 的確定性資料品質外掛。所有統計、去重、schema 契約核查與六維 DAMA 計分皆於宿主行程內以純 TypeScript 完成，避免模型心算表格資料，並提供 4 個專用工具、`/data-quality` 命令、`data-quality-workflow` 技能、`ctx.dataQuality` 服務介面與離線 HTML 報告匯出。

## 快速上手

1. 將外掛安裝至目標 profile：

```sh
dsh plugin --profile web add dsh-data-quality
```

2. 重啟對應的 DSH profile。
3. 在工作階段中直接試一句：`/data-quality 對 ./data/sales.csv 執行 data_profile 產生六維 DAMA 計分卡並指出異常列`，隨後可按需繼續執行 `data_clean`、`data_verify` 或 `data_report`。

## 核心能力

- **確定性六維 DAMA 計分卡**：純 TypeScript 精確計算完整性（completeness）、唯一性（uniqueness）、有效性（validity）、一致性（consistency）、時效性（timeliness）與準確性（accuracy，未提供 schema 契約時如實標註未判定）。
- **多格式資料接入**：原生支援 CSV、TSV、JSON、JSONL 及其 `.gz` 壓縮檔；若環境已裝配 `ctx.officeKit`，還可直接讀取 Office 活頁簿。
- **引用核查與報告比對服務**：透過 `ctx.dataQuality` 暴露 `verifyCitations` / `verifyCitationsIn` 與 `compareReports`，驗證文字引用數字是否與底層資料一致並追蹤清洗前後品質變化。
- **可追溯離線報告與 Web 卡片**：`data_report` 可輸出附證據列樣本的離線 HTML 報告，並在 Web UI 中提供結構化工具卡片視圖。

## 工作原理

![dsh-data-quality 工作流程圖](docs/assets/dsh-data-quality-flow-v5-light.svg)

外掛在 `workspaceRoot` 與 `allowedExtensions` 邊界內串流解析資料檔案，執行確定性指標統計與規則校驗，所有問題皆附帶受 `evidenceRowLimit` 約束的原始列證據，報告按需持久化至工作階段或本地目錄。

## 命令、工具與介面

| 入口 | 類型 | 作用說明 |
|---|---|---|
| `data_profile` | 工具 | 產生欄位畫像、型別分布、重複列與六維 DAMA 計分卡 |
| `data_clean` | 工具 | 依顯式規則執行確定性清洗並產出新資料檔 |
| `data_verify` | 工具 | 依 schema 契約與品質門禁核查資料合規性 |
| `data_report` | 工具 | 彙總畫像與核查結果，產生可回查 Markdown / 離線 HTML 報告 |
| `/data-quality` | 斜線命令 | 快速觸發資料品質檢查與報告檢視 |
| `data-quality-workflow` | 技能 | 引導模型按「畫像 → 核查 → 清洗 → 複核」標準流程執行 |

## 設定

以下列出最常用的 7 個核心設定鍵；全部 11 個設定鍵、型別與預設值見 [docs/configuration.md](docs/configuration.md)。

| 設定鍵 | 型別 | 預設值 | 說明 |
|---|---|---|---|
| `enabled` | `boolean` | `true` | 是否啟用資料品質工具、命令與服務 |
| `maxRows` | `number` | `200000` | 單次解析允許處理的最大列數上限 |
| `maxFileSizeMB` | `number` | `50` | 允許讀取的單檔體積上限（MB） |
| `evidenceRowLimit` | `number` | `20` | 每類異常問題在報告中附帶的最大證據列數量 |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | 允許讀取的副檔名白名單 |
| `workspaceRoot` | `string` | `""` | 限制資料讀寫的根目錄（預設跟隨目前工作區） |
| `storeReports` | `boolean` | `true` | 是否將產生的品質報告持久化以便後續 `compareReports` 比對 |

## 安全邊界、權限與已知限制

- **聲明權限**：`filesystem:read`、`filesystem:write`、`session:read`、`session:write`、`native-code:none`。
- **路徑與規模邊界**：檔案讀取嚴格限制在 `workspaceRoot` 與 `allowedExtensions` 內，超過 `maxFileSizeMB` 或 `maxRows` 的檔案會提前拒絕以防記憶體溢位。
- **準確性維度前提**：在未提供顯式 schema 契約或真值參照時，DAMA 六維中的 `accuracy` 維度會保持未判定狀態，不會虛構分值。

## 相容性

DSH `>=0.4.0-rc.1 <0.5.0-0`（已對齊 `0.4.1-alpha.1` PTC 預設模式：唯讀 `data_profile` / `data_verify` / `data_report` 標註 `isConcurrencySafe`） · Node `^24.22.3 || >=26.13.1` · 協定 `harness-profile` · 授權條款 `Apache-2.0`

## 擴展與進階

- **跨外掛引用校驗**：報告撰寫或研報分析外掛可直接注入 `ctx.dataQuality`，在輸出前呼叫 `verifyCitationsIn` 自動核驗正文中的統計數字。
- **Office 活頁簿聯動**：搭配 `ctx.officeKit` 服務時，無需手工匯出 CSV 即可直接對 `.xlsx` 工作表執行畫像與門禁核查。

## FAQ

**Q：為什麼 `data_profile` 結果裡的 `accuracy` 顯示未判定？**
準確性需要對照外部 schema 契約或業務規則校驗；傳入契約後呼叫 `data_verify` 即可計算該維度得分。

**Q：`data_clean` 會直接覆蓋原始資料檔嗎？**
預設輸出到新的清洗目標路徑並保留原始檔案，便於透過 `compareReports` 對比清洗前後的指標變化。

## 生態與互操作

`dsh-data-quality` 是 PerryLink DSH 外掛家族成員，可與 `dsh-office-kit`、`dsh-param-repair` 等資料與文件外掛協同工作。完整外掛目錄見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```sh
pnpm install
pnpm run check
```

基於 [Apache-2.0](LICENSE) 授權條款開源。
