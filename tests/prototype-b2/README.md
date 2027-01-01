# B2案の試作の互換性検証

[B2案の試作](../../prototypes/b2/README.md) の出力を、公式 `symbol-sdk` 3.3.3と比べる調査用のコードです。期待値は、別にインストールした公式SDKから作ります。署名器の実機は使わず、ネットワークにも接続しません。

## 実行方法

Node.js 26で、[バンドルサイズの計測](../../benchmarks/bundle-size/README.md) の依存パッケージと、試作のビルドが必要です。

```sh
git clone --depth 1 --branch sdk/javascript/v3.3.3 https://github.com/symbol/symbol.git /path/to/symbol
git clone --branch v0.2.0 https://github.com/ccHarvestasya/kusabit-sss-adapter.git /path/to/adapter
(cd /path/to/adapter && npm ci --ignore-scripts)
SYMBOL_REPO=/path/to/symbol ADAPTER_REPO=/path/to/adapter node verify.mjs
```

結果は `results/node.json` に保存します。不一致があれば終了コードが1になります。`ADAPTER_REPO` を省くと、アダプタとの連携だけを飛ばします。

## 確認する内容

| 項目 | 内容 |
| --- | --- |
| 公式のテストベクター | 29種別、100件の復元と再シリアライズ、ハッシュ、署名対象 |
| アグリゲート | 内部トランザクション0〜100件の作成と `transactionsHash` |
| 署名検証 | 署名、連署、改変した署名対象、公式の署名ベクター500件 |
| 境界値と不正な入力 | 64ビットの上限、長さの不一致、短すぎる入力、型の誤り、1バイトを変えた入力 |
| kusabit-sss-adapterとの連携 | 模擬のKusabit WalletとSSSへの受け渡し、署名器が内容を変えた場合の検出 |

ソースと、最適化後のバンドル（`pure/full`）の両方を調べます。バンドラーの設定で必要な処理が消えていないことを確かめるためです。

特殊な公開鍵に対する判定は、ブラウザの実装に左右されるため、[実行時性能の計測](../../benchmarks/runtime/README.md) の `b2-judge` で3つのブラウザを使って調べます。

`verify.mjs` の秘密鍵は、公式READMEに掲載されている例と、単純なテスト用の値です。実際の資産には使わないでください。
