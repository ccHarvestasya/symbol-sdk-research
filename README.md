# symbol-sdk-research

公式JavaScript版Symbol SDKの構造、依存関係、ブラウザ環境での性能を調べ、秘密鍵を保持しない軽量なSDKを実現できるかを評価する技術調査プロジェクトです。

`symbol-sdk-research` は暫定名称です。このリポジトリは調査用であり、将来開発する可能性のあるライブラリ本体ではありません。利用できるSDKやパッケージは提供していません。

## 背景と対象

PCとスマートフォンで外部署名器を利用できる環境が整い、Symbolのブラウザウォレットの開発を検討しています。署名や秘密鍵の管理を外部署名器に任せる場合、公式SDKの一部の機能が不要になり、配信サイズや初期化処理を減らせる可能性があります。

ウォレットに限らず、外部署名器を利用する一般的なSymbol Webアプリケーションへの応用も視野に入れます。確認の対象とする外部署名器は、Kusabit WalletとSSS Extensionです。NEM向けの機能は対象外とします。

「暗号処理がSDKを重くしている主な要因である」という見方は検証前の仮説です。それ以外の要因も調べます。

## 現在の状態

STEP 5（試作と互換性検証）と、その結果を加えたSTEP 4の最終比較を終え、承認された段階です。結果は [軽量化方式の比較](docs/approach-comparison.md) にあります。採用する方式は決まっていません。これまでの結果は [STEP 1 調査報告書](docs/step1-report.md)、[STEP 2 機能分類](docs/feature-classification.md)、[STEP 3 計測結果](docs/benchmark-results.md) にあります。

| STEP | 内容 | 成果物 | 状態 |
| --- | --- | --- | --- |
| - | 調査計画 | [research-plan.md](docs/research-plan.md) | 作成済み |
| 1 | 公式SDKの構造調査 | [step1-report.md](docs/step1-report.md)、[バンドルサイズの計測](benchmarks/bundle-size/README.md) | 完了（承認済み） |
| 2 | 機能分類 | [feature-classification.md](docs/feature-classification.md)、[SDK間の相互運用の確認](tests/sdk-interop/README.md) | 完了（承認済み） |
| 3 | 性能調査 | [benchmark-spec.md](docs/benchmark-spec.md)、[benchmark-results.md](docs/benchmark-results.md)、[実行時性能の計測](benchmarks/runtime/README.md) | 完了（承認済み） |
| 4 | 軽量化方式の比較 | [approach-comparison.md](docs/approach-comparison.md) | 最終比較が完了（承認済み） |
| 5 | 試作と互換性検証 | [prototypes/](prototypes/README.md)、[tests/](tests/README.md) | 完了（承認済み） |

## ディレクトリ構成

| パス | 内容 |
| --- | --- |
| `docs/` | 調査計画、調査結果、比較評価 |
| `benchmarks/` | 性能測定用のコードと設定 |
| `prototypes/` | 調査用の試作（製品用の実装ではない） |
| `tests/` | 公式SDKを基準とする互換性検証 |
| `.agents/` | 作業用の共通スキル（[別リポジトリ](https://github.com/ccHarvestasya/.agents)から取り込んだもの） |

作業時の規則は [AGENTS.md](AGENTS.md) を参照してください。

## ライセンス

このリポジトリ独自の成果物（調査文書、計測と検証のコード、計測結果）は [MITライセンス](LICENSE) で提供します。

次のものには適用しません。それぞれの既存のライセンスに従います。

- `.agents/`（Apache License 2.0。本文は [.agents/LICENSE](.agents/LICENSE)）
- 調査対象のSDK、署名器、ライブラリなど、第三者のコード
- 文書に引用した第三者の資料と、そのコードの断片
- `npm` でインストールする依存パッケージ

将来SDK本体を開発する場合、そのライセンスは別に決めます。
