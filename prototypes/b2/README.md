# B2案の試作

公式 `symbol-sdk` 3.3.3の公開APIだけを使い、秘密鍵を扱わない構成を確かめるための調査用コードです。製品用ではなく、配布もしません。公式SDKのコードは取り込んでいません。

結果の考察は [軽量化方式の比較](../../docs/approach-comparison.md)、互換性の検証は [tests/prototype-b2](../../tests/prototype-b2/README.md) にあります。

## 含む機能

| ファイル | 内容 |
| --- | --- |
| `src/index.js` | 公式の公開APIから、`SymbolTransactionFactory`、`Network`、`Address`、`NetworkTimestamp`、ID生成、`models`、`PublicKey` を再び公開する。下の2つも公開する |
| `src/payload.js` | トランザクションハッシュ、署名対象の抽出、`transactionsHash`。シリアライズ済みのバイト列だけを扱う |
| `src/verify.js` | 署名検証。公開鍵を検査してから、Web Cryptoで検証する |

`SymbolFacade` は署名と暗号化の処理を読み込むため、使いません。署名、暗号化、署名器との接続、アナウンスは含みません。

## ビルド

[バンドルサイズの計測](../../benchmarks/bundle-size/README.md) の依存パッケージを先にインストールしておきます。webpackとNode.js互換のパッケージは、計測条件をそろえるため、そこのものを使います。

```sh
npm ci --ignore-scripts
node build.mjs
```

`dist/` に4件のバンドルができます。`published` は設定なし、`pure` はSDKのソースに副作用がないとwebpackに伝えたもので、軽量になるのは `pure` だけです。`core` は署名検証を含まず、`full` は試作の全機能を含みます。

## 注意

- 公式パッケージ全体をインストールするため、使わない暗号ライブラリも `node_modules` に入ります。`npm audit` は、それらの既知の問題を報告します。`pure` のバンドルには入りません。
- この `package.json` の `sideEffects` は、`entries/` を対象外にしています。副作用のあるファイルまで対象にすると、必要な処理が警告なしに消えます。
