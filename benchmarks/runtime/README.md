# 実行時性能の計測

公式 `symbol-sdk` 3.3.3と派生版 `@nemnesia/symbol-sdk` 3.3.2-pure.2について、読み込み、初期化、トランザクションの処理、署名検証の時間と、メモリ使用量を比べる調査用のコードです。条件は [計測仕様](../../docs/benchmark-spec.md)、考察は [計測結果](../../docs/benchmark-results.md) にあります。

## 実行方法

先に [バンドルサイズの計測](../bundle-size/README.md) の `npm ci --ignore-scripts` と `node build.mjs` を済ませます。依存パッケージとバンドルは、そこで作ったものを使います。

```sh
node build.mjs
export CHROMIUM_PATH=/path/to/chromium     # 完全版のChromium。headless shellではメモリを計測できない
export SYMBOL_REPO=/path/to/symbol         # 公式リポジトリ（コミット7c5bd51）
export EDGE_PATH='C:\...\msedge.exe'       # WSL2から起動する、Windowsのパス
export FIREFOX_PATH='C:\...\firefox.exe'
./run-session.sh 1
./run-session.sh 2
node report.mjs
```

1回の `run-session.sh` に約30分かかります。時間を計測するため、並列には実行しません。途中で止めた場合は、同じコマンドで続きから再開します。最初から計測し直す場合は、`results/raw/` のファイルを別の場所へ移してください。

1項目だけを試す場合は `node run.mjs --env=E1 --part=N1 --blocks=1 --pilot` のように実行します。`--pilot` の結果は `dist/pilot/` に保存され、集計には含まれません。

EdgeとFirefoxは、一時的なプロファイルで起動し、終わると閉じてプロファイルを削除します。起動をきっかけに、ブラウザの自動更新が適用されることがあります。

## 構成

| パス | 内容 |
| --- | --- |
| `entries/` | 処理時間（`ops-`）と署名検証（`verify-`）のエントリーコード |
| `lib/common.mjs` | 計測の対象と、順序を決める乱数 |
| `lib/data.mjs` | 入力と期待値。期待値は公式SDKから作る |
| `lib/page.js` | ブラウザ側の計測処理 |
| `run.mjs` | 配信、ブラウザの起動、結果の保存 |
| `report.mjs` | 集計 |
| `results/raw/` | 生データ（1行が1回の計測） |
| `results/summary.md`、`summary.json` | 集計結果 |

署名検証の入力と署名に使う秘密鍵は、公式READMEに掲載されているテスト用の値です。実際の資産には使わないでください。
