# dsh-data-quality

> モデルに表計算を暗算させない——ワークスペースのデータを渡すだけで、監査可能なプロファイル・クレンジング・スキーマ検証・品質ゲート・レポートを取得します。

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-data-quality
```

![dsh-data-quality ツール結果カード](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

## 概要

`dsh-data-quality` は DeepSeek Harness 向けの決定論的データ品質プラグインです。集計・重複検出・スキーマ契約チェック・DAMA 6 次元スコアリングをホストプロセス内の純粋な TypeScript で実行し、4 つの専用ツール、`/data-quality` コマンド、`data-quality-workflow` スキル、`ctx.dataQuality` サービス、オフライン HTML レポートおよび Web ツールカードを提供します。

## クイックスタート

1. 対象プロファイルにプラグインをインストールします：

```sh
dsh plugin --profile web add dsh-data-quality
```

2. 対象の DSH プロファイルを再起動します。
3. チャットで試します：`/data-quality Run data_profile on ./data/sales.csv to generate a 6-dimension DAMA scorecard and flag dirty rows`。その後、必要に応じて `data_clean`、`data_verify`、`data_report` を実行します。

## 主な機能

- **決定論的 DAMA 6 次元スコアカード**：完全性（completeness）・一意性（uniqueness）・妥当性（validity）・一貫性（consistency）・適時性（timeliness）・正確性（accuracy、スキーマ契約がない場合は未判定と明示）を純粋な TypeScript で算出します。
- **マルチフォーマット対応**：CSV・TSV・JSON・JSONL および `.gz` 圧縮ファイルをネイティブに読み込み、`ctx.officeKit` がある環境では `.xlsx` ワークブックも直接解析できます。
- **引用数値検証とレポート比較**：`ctx.dataQuality` で `verifyCitations` / `verifyCitationsIn` / `compareReports` を公開し、本文中の数値と元データの一致確認やクレンジング前後の変化追跡を行えます。
- **監査可能なオフラインレポートと Web カード**：`data_report` は根拠行サンプル付きのオフライン HTML レポートを出力し、Web UI に構造化ツールカードを表示します。

## 動作の仕組み

![dsh-data-quality ワークフロー図](docs/assets/dsh-data-quality-flow-v5-light.svg)

`workspaceRoot` と `allowedExtensions` の境界内でデータファイルをストリーミング解析し、決定論的な指標算出とルール検証を行います。各問題には `evidenceRowLimit` で上限管理された根拠行が添付され、レポートは必要に応じて永続化されます。

## コマンド・ツール・UI

| エントリ | 種別 | 用途 |
|---|---|---|
| `data_profile` | ツール | 列プロファイル・型混在・重複行・DAMA 6 次元スコアカードを算出 |
| `data_clean` | ツール | 明示的なルールで決定論的クレンジングを実行し新ファイルへ出力 |
| `data_verify` | ツール | スキーマ契約と品質ゲートに対する適合性を検証 |
| `data_report` | ツール | 根拠付きの Markdown / オフライン HTML 品質レポートを生成 |
| `/data-quality` | スラッシュコマンド | データ品質チェックと保存済みレポートの素早い確認 |
| `data-quality-workflow` | スキル | 「プロファイル → 検証 → クレンジング → 再検証」の標準フローを案内 |

## 設定

代表的な 7 つの設定キーを示します。全 11 キー・型・既定値は [docs/configuration.md](docs/configuration.md) を参照してください。

| キー | 型 | 既定値 | 説明 |
|---|---|---|---|
| `enabled` | `boolean` | `true` | データ品質ツール・コマンド・サービスの有効化 |
| `maxRows` | `number` | `200000` | 1 回の解析で許容する最大行数 |
| `maxFileSizeMB` | `number` | `50` | 読み取り可能な単一ファイルサイズ上限（MB） |
| `evidenceRowLimit` | `number` | `20` | 問題カテゴリごとに添付する根拠サンプル行の上限 |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | 読み取りを許可する拡張子リスト |
| `workspaceRoot` | `string` | `""` | データ読み書きを制限するルートディレクトリ（既定は現在のワークスペース） |
| `storeReports` | `boolean` | `true` | 後続の `compareReports` 比較用に品質レポートを永続化するか |

## セキュリティ境界・権限・既知の制限

- **宣言権限**：`filesystem:read`、`filesystem:write`、`session:read`、`session:write`、`native-code:none`。
- **パスとサイズの上限**：アクセスは `workspaceRoot` と `allowedExtensions` 内に制限され、`maxFileSizeMB` または `maxRows` を超えるファイルは早期拒否されます。
- **正確性次元の前提**：明示的なスキーマ契約や真値参照がない場合、`accuracy` 次元は架空の点数を出さず未判定のまま維持されます。

## 互換性

DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応：読み取り専用ツールに `isConcurrencySafe` を付与） · Node `^24.22.3 || >=26.13.1` · プロトコル `harness-profile` · ライセンス `Apache-2.0`

## 拡張と応用

- **プラグイン横断の引用検証**：レポート作成プラグイン等から `ctx.dataQuality` を注入し、`verifyCitationsIn` で本文中の統計数値を元データと照合できます。
- **Office ワークブック連携**：`ctx.officeKit` 併用時は CSV 変換なしで `.xlsx` シートを直接プロファイル・検証できます。

## FAQ

**Q：`data_profile` の結果で `accuracy` が未判定になるのはなぜですか？**
正確性は外部スキーマ契約や業務ルールとの照合が必要なためです。契約を渡して `data_verify` を実行すると算出されます。

**Q：`data_clean` は元のデータファイルを上書きしますか？**
既定では新しい出力パスに書き込み、元ファイルを保持するため、`compareReports` で前後比較が可能です。

## エコシステムと相互運用

`dsh-data-quality` は PerryLink DSH プラグイン群の一部であり、`dsh-office-kit` や `dsh-param-repair` と連携できます。全体一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) ライセンスで公開されています。
