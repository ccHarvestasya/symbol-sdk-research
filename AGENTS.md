# AGENTS.md

## 対象と責務

- このリポジトリの責務：公式JavaScript版Symbol SDKを調査し、秘密鍵を保持しない軽量なSDKの実現可能性を評価する。
- 位置付けは技術調査であり、製品開発ではない。ライブラリ本体の開発は、調査後に別途判断する。
- 作業対象：調査文書（`docs/`）、性能測定（`benchmarks/`）、調査用の試作（`prototypes/`）、互換性検証（`tests/`）。

## 正式資料

| 種別 | 所在 |
| --- | --- |
| 目的と現在の状態 | `README.md` |
| 調査の範囲、手順、完了条件、未決事項 | `docs/research-plan.md` |
| 計測条件 | `docs/benchmark-spec.md` |
| ライセンスと適用範囲 | `LICENSE`、`README.md` |

## 成果物の出力先

| 種別 | 出力先 |
| --- | --- |
| 公式SDKの版、構造、依存関係、バンドルサイズ、ライセンス | `docs/step1-report.md` |
| 機能の分類、外部署名器との責任境界、派生版との比較 | `docs/feature-classification.md` |
| 計測結果と考察 | `docs/benchmark-results.md` |
| 軽量化方式の比較と評価 | `docs/approach-comparison.md` |

各文書の冒頭に状態（未着手、調査中、完了など）を書く。状態を変えたら `README.md` の表も更新する。

## 対象の範囲と用語

- 外部署名器はKusabit WalletとSSS Extensionを対象とする。特定の署名器に依存する構成を前提にしない。
- `@nemnesia/symbol-sdk` は比較対象であり、採用を前提としない。
- NEM向けの機能は対象外とする。Symbol向けの機能から参照される共通モジュールと、NEM関連の依存関係は対象に含める。
- 機能の分類は5つ（ブラウザウォレット側で必要、外部署名器側で実施可能、ウォレットの提供機能によって必要、不要、判断保留）、軽量化方式はA〜E案を使う。定義は `docs/research-plan.md` に従う。

## 工程と承認

- 調査はSTEP単位で進める。STEPの開始、軽量化方式の選定、試作の開始には利用者の承認を得る。
- 承認されていない工程を先行しない。独立レビューは利用者が依頼した場合に行う。
- 不明点や規約との矛盾は、独断で解決せず、根拠と影響を示して報告する。

## 調査の規則

- 一次資料と実際のソースコードを根拠とする。記憶や一般知識だけで断定しない。
- 事実、推測、仮説、評価を区別して書く。未調査の事項を推測で埋めず、「未調査」または「未確認」と書く。
- 調査結果には参照元、バージョン、コミットを記録する。GitHubのコードは、コミットを固定したURLとファイルパスで示す。
- プロトコル仕様、Catbufferスキーマ、ノード実装の動作、SDKの便宜的なAPIを混同しない。
- 暗号処理が重量化の主要因であるという仮説を前提にしない。暗号処理以外の要因も調べる。
- 必要な暗号処理の排除を目的にしない。互換性や安全性を損なう軽量化を安易に採用しない。
- 機能の必要性と、現在のSDKでの実装上の依存関係を分けて扱う。
- 外部署名器が提供する機能は、実際のインターフェースや仕様を確認するまで断定しない。公開ソースと配布版が異なる場合があるため、どちらを確認したかを書く。
- 期待と異なる結果、失敗した計測、選択的インポートができないことも結果として記録する。

## 試作と検証の規則

- `prototypes/` のコードは調査用とし、製品用の実装として配布、公開しない。
- 公式SDKのコードを取り込む前に、ライセンスと再利用条件を確認する。取り込んだ場合は出所のコミットを記録する。
- 互換性は公式SDKの出力と比較して確認する。期待値を試作の出力から作らない。
- ブロックチェーンの数量の計算に浮動小数を使わない。
- 秘密鍵、ニーモニック、トークンなどの実際の秘密情報を、コード、文書、ログ、コミットに含めない。鍵が必要な検証では、公開されたテスト専用の値を使う。
- Mainnetへのアナウンスを行わない。Testnetへのアナウンスは、利用者の承認を得てから行う。

## Change-aware validation

| 変更範囲 | 検証手順 |
| --- | --- |
| 文書、エージェント指示のみ | 相対リンクの参照先、文書間の状態の一致、空白エラー（`git diff --check`、未追跡ファイルは内容を直接確認）を確認する |
| `benchmarks/bundle-size/` | 同ディレクトリで `node build.mjs`、`CHROMIUM_PATH=<Chromiumの場所> node verify.mjs`、`node --max-old-space-size=3072 report.mjs` を実行する |
| `tests/sdk-interop/` | 同ディレクトリで `SYMBOL_REPO=<公式リポジトリ> node verify.mjs`、`CHROMIUM_PATH=<Chromiumの場所> node browser.mjs` を実行し、`results/` の差分を確認する |
| `benchmarks/runtime/` | 同ディレクトリで `node build.mjs`、`node run.mjs --part=N1 --blocks=1 --pilot` と `--part=ops`、`--part=verify`、`--part=judge` の試行、`node report.mjs` を実行する（環境変数は同ディレクトリの `README.md`）。試作を含む項目（`b2-`）に影響する変更では、その試行と `node report-b2.mjs` も実行する。計測条件に影響する変更では、`run-session.sh` または `run-b2.sh` で計測し直す |
| `prototypes/b2/`、`tests/prototype-b2/` | `prototypes/b2/` で `node build.mjs`、`tests/prototype-b2/` で `SYMBOL_REPO=<公式リポジトリ> ADAPTER_REPO=<kusabit-sss-adapter> node verify.mjs` を実行する。バンドルが変わる変更では、`benchmarks/runtime/` で `b2-judge`、`b2-N1`、`b2-memory` の試行も行う |
| その他の `prototypes/`、`tests/` と `benchmarks/` | 未定義。コードを追加するときにコマンドを決め、ここに記載する |

実行していない検証を成功と報告しない。未実行の検証は理由とともに報告する。

## Git・公開範囲

- 独自の成果物はMITライセンスとする。`.agents/`、第三者のコード、引用資料のライセンスは変更しない。
- コミットは利用者が依頼した場合に行う。メッセージは Conventional Commits 形式の日本語とする。
- プッシュ、リモートリポジトリの設定変更、公開は、利用者の明示的な指示がある場合だけ行う。

## スキル

- `.agents/` は <https://github.com/ccHarvestasya/.agents> をGit Subtreeで取り込んだもの。このリポジトリでは編集せず、変更は上流で行う。
- 使用するスキルは `git-commit` だけとする。作成、レビュー、進行管理のスキルは、利用者が指定した場合だけ使う。
- `.claude/skills/` には、`git-commit` と、その参照先の共通資料（`project-common`、`human-common`）だけをリンクする。
- 更新：作業ツリーがクリーンな状態で `git subtree pull --prefix=.agents https://github.com/ccHarvestasya/.agents.git main --squash` を実行する。
- `.agents/AGENTS.md` は上流の開発用であり、このリポジトリには適用しない。
