# バンドルサイズの計測

公式 `symbol-sdk` 3.3.3と派生版 `@nemnesia/symbol-sdk` 3.3.2-pure.2のバンドルサイズを、使い方とバンドラーごとに比較する調査用のコードです。結果の考察は、公式が [STEP 1 調査報告書](../../docs/step1-report.md)、派生版が [STEP 2 機能分類](../../docs/feature-classification.md)、暗号化を含めた構成（`-wallet`）が [軽量化方式の比較](../../docs/approach-comparison.md) にあります。

## 実行方法

Node.js 26とChromiumが必要です。このディレクトリで実行します。

```sh
npm ci --ignore-scripts
node build.mjs
CHROMIUM_PATH=/path/to/chromium node verify.mjs
node --max-old-space-size=3072 report.mjs
```

| スクリプト | 内容 |
| --- | --- |
| `build.mjs` | 全186件をビルドし、`dist/` に出力する。`node build.mjs webpack/published` のように、対象を絞れる |
| `verify.mjs` | 全バンドルをブラウザで実行し、Node.jsで実行したSDKの結果と比較する |
| `report.mjs` | サイズと内訳を集計し、`results/` に保存する。既定のメモリ上限では足りない |

## 構成

| パス | 内容 |
| --- | --- |
| `entries/` | 計測する使い方ごとのエントリーコード。`pub-` は公開API、`int-` は公開されていない内部ファイル、`fork-` は派生版の公開APIを使う |
| `lib/scenarios.mjs` | 計測する使い方と条件の一覧 |
| `lib/classify.mjs` | 内訳の分類規則 |
| `results/` | 計測結果 |

`int-` と、条件 `assume-pure`、`no-crypto` は、分離した場合の効果を見積もるためのものです。公式が保証する使い方ではありません。

`lib/input.mjs` の秘密鍵は、公式READMEに掲載されている例と、計測用の単純な値です。実際の資産には使わないでください。
