# dsh-data-quality 完整配置参考

本页列出 `dsh-data-quality` 的全部 11 个配置键，主 `README.md` 仅展示最高频的 7 个键。

## 全部配置键（11 个）

| 键 | 默认值 | 含义 |
|---|---|---|
| `enabled` | `true` | 总开关；设为 `false` 时完全不挂载 |
| `maxRows` | `200000` | 单次加载的硬行数上限；超限显式拒绝（可使用工具的 `sample` 参数） |
| `maxFileSizeMB` | `64` | 单次加载的硬文件体积上限（MiB） |
| `defaultTolerance` | `1e-9` | 引用核查未指定 `tolerance` 时数值比较的默认相对容差 |
| `evidenceRowLimit` | `20` | 单次结果中失败行证据（核查）与预览行（清洗）的上限 |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | 允许读取的数据集扩展名；`.gz` 自动解压，Office 格式依赖可选 `ctx.officeKit` 桥 |
| `workspaceRoot` | `""` | 服务级调用（如 `verifyCitations`）无会话工作区时使用的绝对根目录；空字符串取宿主启动目录 |
| `storeReports` | `true` | 将运行报告持久化到 `data_quality` 存储域并返回 `reportKey` |
| `scorecardWeights` | 全为 `1`（等权） | DAMA 六维计分卡权重（`completeness` / `uniqueness` / `validity` / `consistency` / `timeliness` / `accuracy`），均须非负 |
| `maxReportsPerKind` | `0` | 每类报告最多保留份数（按写入顺序淘汰最旧）；`0` 表示不限制 |
| `timelinessMaxAgeDays` | `0` | 早于当前时钟该天数的日期在计分卡中判为不及时；`0` 表示仅未来日期判为不及时 |

## Profile 配置示例

```yaml
- insert:
    - id: dsh-data-quality
      name: dsh-data-quality
      config:
        maxRows: 200000
        maxFileSizeMB: 64
        storeReports: true
        maxReportsPerKind: 100
```
