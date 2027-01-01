# SDK間の相互運用の確認

公式 `symbol-sdk` 3.3.3、派生版 `@nemnesia/symbol-sdk` 3.3.2-pure.2、SSS Extensionが使うv2 SDK（2.0.4と2.0.7）の出力を比べる、調査用のコードです。結果の考察は [STEP 2 機能分類](../../docs/feature-classification.md) にあります。

署名器の実機は使いません。ネットワークにも接続しません。

## 実行方法

Node.js 26、Chromium、公式リポジトリのチェックアウトが必要です。このディレクトリで実行します。

```sh
npm ci --ignore-scripts
git clone --depth 1 --branch sdk/javascript/v3.3.3 https://github.com/symbol/symbol.git /path/to/symbol
SYMBOL_REPO=/path/to/symbol node verify.mjs
CHROMIUM_PATH=/path/to/chromium node browser.mjs
```

| スクリプト | 内容 | 結果 |
| --- | --- | --- |
| `verify.mjs` | 派生版と公式の比較、v2 SDKでの復元・署名・連署・暗号化、署名後の改変の検出 | `results/node.json` |
| `browser.mjs` | 派生版の暗号化と復号を、HTTPSに相当するページと通常のHTTPのページで実行する | `results/browser.json` |

スクリプトは結果を記録するだけで、不一致があっても失敗にはなりません。不一致も調査結果として扱うためです。

`verify.mjs` の秘密鍵は、公式READMEに掲載されている例と、単純なテスト用の値です。実際の資産には使わないでください。
