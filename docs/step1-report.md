# STEP 1 調査報告書：公式Symbol SDKの構造

- 状態：完了（承認済み、2027-01-01）
- 調査日：2027-01-01
- 対象：`symbol-sdk` 3.3.3（コミット `7c5bd51293c1202701d10daf2afcb6c060e45c30`）

## 要約

1. **公開APIのどれを使っても、ほぼSDK全体が読み込まれる。** webpackでの計測では、トランザクションモデルだけを使ってもJavaScriptはgzipで441.7 KiB、さらにWASMが263.7 KiB加わる。`SymbolFacade` を使う場合（449.8 KiB）とほとんど変わらない。
2. **重量化の主因は、署名そのものではなく、ニーモニックとNode.js互換の暗号ライブラリである。** `SymbolFacade` を使うバンドルでは、`bitcore-mnemonic` とその依存、および `crypto-browserify`・`bn.js`・`elliptic` などが、圧縮前の約76%を占める。SDK自身の署名・鍵・暗号化のコードは約1%である。ただし、署名用のWASMがこれとは別に読み込まれる。
3. **SDKの内部は、必要な機能だけを分離できる構造に近い。** トランザクションの作成、シリアライズ、ハッシュ計算に必要な内部モジュールだけなら、gzipで約49 KiBになり、WASMも読み込まれない。
4. **分離を妨げている要因は3つある。** `package.json` に `sideEffects` の宣言がないこと、`SymbolFacade` が署名と暗号化を静的に参照していること、内部モジュールを `exports` で公開していないことである。
5. **「暗号関連は不要」とは言えない。** SHA3-256とRIPEMD-160は、アドレス生成、ID生成、トランザクションハッシュ、アグリゲートの組み立てに必要である。
6. SDKを改変しなくても、利用側のバンドラー設定で「SDKに副作用がない」と指定すれば、公開APIの `SymbolTransactionFactory` だけを使う構成はgzipで49.0 KiBになった。ただし、公式が保証する使い方ではない。

記述の区分は次のとおり。特に断りのない記述は、ソースコードまたは実測で確認した**事実**である。**推測**と**評価**はその都度明記する。

## 1. 調査対象とバージョン

| 項目 | 内容 |
| --- | --- |
| npmパッケージ | `symbol-sdk` 3.3.3（`latest`、2026-08-31公開） |
| 完全性ハッシュ | `sha512-bPZsEjIb4LS2PeJ5L5fxrHJ/6NlFxtA7MV7j3IYhDnkIIugni4FIHiHtSnBVdikO2bi934Rx5dq3tyAi2oSPnw==`（取得したファイルで一致を確認） |
| リポジトリ | <https://github.com/symbol/symbol> の `sdk/javascript` |
| タグ | `sdk/javascript/v3.3.3` |
| コミット | `7c5bd51293c1202701d10daf2afcb6c060e45c30`（npmの `gitHead` と一致） |

- npmで配布されている `src/`、`README.md`、`package.json` は、タグの内容と完全に一致した。配布物だけに含まれるのは、ビルドで生成される `dist/` と `ts/`（型定義）である。
- 調査時点の `main`（`7b3898211fb9858e8cc4635d0e0c2c8f69e0b361`）との差は、`sdk/javascript` の `package.json` と `package-lock.json` だけだった。SDKのソースと `catbuffer/` に差はない。
- `sdk/javascript` とリポジトリのルートに、AGENTS.mdなどの開発規約は見つからなかった。

以下、ソースの場所は特に断りがない限り `sdk/javascript/` からの相対パスで示し、リンクは上記コミットに固定している。

## 2. SDKの全体構造

### 2.1 ディレクトリ構成

| パス | 内容 |
| --- | --- |
| `src/` | SDK本体（JavaScript、49ファイル、23,835行） |
| `src/symbol/`、`src/nem/` | チェーンごとの実装 |
| `src/facade/` | `SymbolFacade`、`NemFacade` |
| `src/impl/` | Ed25519、暗号化補助などの内部実装 |
| `src/utils/` | バイト変換、Base32など |
| `generator/`、`generator_ts/` | モデルと記述子を生成するPythonコード |
| `wasm/` | Ed25519を実装したRustコード |
| `test/`、`vectors/`、`examples/` | テスト、テストベクターの実行、使用例 |

### 2.2 公開APIとエントリーポイント

[`package.json`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/package.json#L8-L24) の `exports` が公開するのは次の3つだけである。

| エントリーポイント | 主な公開内容 |
| --- | --- |
| `symbol-sdk` | `BaseValue`、`Bip32`、`ByteArray`、`Hash256`、`PrivateKey`、`PublicKey`、`SharedKey256`、`Signature`、`NetworkLocator`、`utils`（[`src/index.js:21-82`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/index.js#L21-L82)） |
| `symbol-sdk/symbol` | `SymbolFacade`、`SymbolTransactionFactory`、`Address`、`Network`、`MessageEncoder`、`KeyPair`、`Verifier`、ID生成、Merkle証明、メタデータ、`models`、`descriptors` など（[`src/symbol/index.js:26-132`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/index.js#L26-L132)） |
| `symbol-sdk/nem` | NEM向けの同様の機能 |

- これ以外のパスは読み込めない。`symbol-sdk/src/symbol/models.js` を指定すると `ERR_PACKAGE_PATH_NOT_EXPORTED` になることを確認した。つまり、**公開された個別モジュールは存在しない**。
- アグリゲートのハッシュ計算に使う `MerkleHashBuilder` は公開されておらず、`SymbolFacade.hashEmbeddedTransactions` を通して使う。

### 2.3 モジュール形式

- `"type": "module"` のESMだけを配布しており、CommonJS版はない。今回使ったNode.js 26では `require()` でも読み込めたが、これはNode.js側の機能による。
- `sideEffects` の宣言はない。

### 2.4 SymbolとNEMの分離

- エントリーポイント、モデル、Facadeはチェーンごとに分かれている。`symbol-sdk/symbol` を使ったバンドルに、NEMのモデルは含まれなかった。
- Ed25519、共有鍵の導出、暗号化の補助、ネットワークの基底クラス、ファクトリーの基盤は両方で共有している。このためSymbolだけを使う場合も、NEM用のハッシュ方式（Keccak）への参照が残る（[`src/impl/ed25519_js.js:5-8`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/impl/ed25519_js.js#L5-L8)）。

### 2.5 自動生成コードと手書きコード

| 区分 | ファイル | 行数 |
| --- | --- | ---: |
| 自動生成 | `src/symbol/models.js`、`src/nem/models.js` | 16,084 |
| 自動生成 | `src/symbol/models_ts.js`、`src/nem/models_ts.js`（型付き記述子） | 1,827 |
| 第三者コードの改変 | `src/impl/external/tweetnacl-nacl-fast-symbol.js` | 820 |
| 手書き | 上記以外 | 5,104 |

- モデルは、`catbuffer/schemas/` のスキーマから `catbuffer/parser` と `generator/` で生成される（[`scripts/run_catbuffer_generator.sh:5-19`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/scripts/run_catbuffer_generator.sh#L5-L19)）。
- この手順を実行し、**生成された4ファイルがリポジトリの内容とバイト単位で一致する**ことを確認した。
- `src/symbol/models.js` には127のクラスがある。トランザクションのほか、ブロック、レシート、ステートメントのモデルも含む。

### 2.6 外部依存とNode.js固有の依存

| 依存 | 用途 | 参照元 |
| --- | --- | --- |
| `@noble/hashes` | SHA3、Keccak、SHA-2、HKDF | `src/symbol/` ほか多数 |
| `ripemd160` | アドレス生成 | [`src/Network.js:3`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Network.js#L3)、[`src/utils/transforms.js:2`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/utils/transforms.js#L2) |
| `bitcore-mnemonic` | BIP39ニーモニック | [`src/Bip32.js:2`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Bip32.js#L2) |
| `symbol-crypto-wasm-node`（任意依存） | Ed25519のWASM実装 | [`src/impl/ed25519_wasm.js:3-5`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/impl/ed25519_wasm.js#L3-L5) |
| `@types/node` | 型定義。実行時には使わない | `package.json` |
| Node.jsの `crypto` | 乱数、HMAC、AES | [`src/CryptoTypes.js:2`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/CryptoTypes.js#L2)、[`src/Bip32.js:3`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Bip32.js#L3)、[`src/Cipher.js:3`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Cipher.js#L3)、[`src/impl/CipherHelpers.js:4`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/impl/CipherHelpers.js#L4) |
| グローバルの `Buffer` | バイト列の変換 | [`src/Network.js:73`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Network.js#L73)、[`src/Cipher.js:9`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Cipher.js#L9)、[`src/symbol/MessageEncoder.js:8`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/MessageEncoder.js#L8) など |
| グローバルの `process` | WASMを使うかの判定 | [`src/impl/ed25519.js:13`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/impl/ed25519.js#L13) |

- `src/CryptoTypes.js` は、`PublicKey` や `Hash256` など秘密鍵と無関係な型も定義している。それでも、`PrivateKey.random` のために `crypto` を読み込む。
- `src/symbol/MessageEncoder.js` は、**読み込んだ時点で** `Buffer` を使う。暗号化を呼び出さなくても、`Buffer` がない環境では読み込みに失敗する。

### 2.7 ブラウザ向けビルド

公式が示す方法は2つある。

1. **配布済みの `dist/bundle.web.js` を使う。** `core`、`nem`、`symbol` のすべてを含む（[`src/index.web.js`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/index.web.js)）。webpackの既定は開発モードで（[`webpack.config.js:14`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/webpack.config.js#L14)）、配布物も最小化されていない。大きさは7.4に示す。
2. **利用側でバンドルする。** READMEは、`crypto`、`path`、`stream`、`process`、`Buffer` の置き換えと、WASMをWeb版へ差し替える設定を求めている（[`README.md`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/README.md) の「Web Application / External Bundler」）。

READMEの設定どおりにwebpack 5.114.5でビルドすると、次の問題が起きた。

| 問題 | 結果 | 回避方法 |
| --- | --- | --- |
| `bitcore-lib` が使う `assert` と `url` の記載がない | ビルド失敗 | 両方のパッケージを追加する |
| `process/browser` に拡張子がない | ESMの解決規則によりビルド失敗 | `process/browser.js` とする |
| `asn1.js` が使う `vm` の記載がない | 警告（ビルドは成功） | `vm: false` を指定する |

### 2.8 ライセンスと再利用条件

| 対象 | 確認できた内容 |
| --- | --- |
| `symbol-sdk` | `package.json` に `MIT` とある。配布物にもリポジトリの `sdk/javascript` にも、ライセンス本文のファイルがない |
| リポジトリ全体 | ルートにLICENSEがない。`catbuffer/parser`（MIT）、`client/catapult`、`client/rest`、`openapi` には個別にある |
| `catbuffer/schemas` | ライセンスの記載が見つからない |
| `symbol-crypto-wasm-node`、`-web` 0.1.1 | `package.json` に `license` の記載がなく、LICENSEもない |
| `tweetnacl-nacl-fast-symbol.js` | `tweetnacl` を基にした改変版とあるが、ライセンスの記載はない（[`src/impl/external/tweetnacl-nacl-fast-symbol.js:1-4`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/impl/external/tweetnacl-nacl-fast-symbol.js#L1-L4)） |
| `unorm`（間接依存） | `MIT or GPL-2.0` の選択制 |
| 主要なその他の依存 | `bitcore-mnemonic`、`bitcore-lib`、`lodash`、`elliptic`、`bn.js`、`ripemd160`、`@noble/hashes`、`crypto-browserify` はMIT |

**評価：** `package.json` の宣言に従えば、MITの条件（著作権表示と許諾文の保持）で再利用できる。ただし、保持すべき本文と著作権者の表記が配布物にない。スキーマとWASMパッケージの条件も明示されていない。抽出やフォークを行う前に、公式へ確認するのが望ましい。本節は法的助言ではない。

## 3. モジュール依存関係図

`symbol-sdk/symbol` から到達する主な依存を示す。赤は署名・鍵・暗号化、緑はハッシュ関数、灰色は自動生成コードである。

```mermaid
graph TD
  index["symbol/index.js<br>(公開エントリー)"] --> Facade["facade/SymbolFacade.js"]
  index --> TxFactory["symbol/TransactionFactory.js"]
  index --> Encoder["symbol/MessageEncoder.js"]
  index --> Voting["symbol/VotingKeysGenerator.js"]
  index --> KeyPair["symbol/KeyPair.js"]
  index --> Desc["symbol/models_ts.js"]
  index --> Models["symbol/models.js"]
  index --> IdGen["symbol/idGenerator.js"]
  index --> Merkle["symbol/merkle.js"]

  Facade --> Bip32["Bip32.js"]
  Facade --> KeyPair
  Facade --> Encoder
  Facade --> SymShared["symbol/SharedKey.js"]
  Facade --> TxFactory
  Facade --> Merkle
  Facade --> Models

  TxFactory --> RuleBased["RuleBasedTransactionFactory.js"]
  TxFactory --> IdGen
  TxFactory --> SymNet["symbol/Network.js"]
  TxFactory --> Models
  Desc --> Models
  IdGen --> SymNet
  SymNet --> Models
  SymNet --> Net["Network.js"]
  SymNet --> CT["CryptoTypes.js"]
  Merkle --> CT

  Voting --> KeyPair
  Encoder --> KeyPair
  Encoder --> SymShared
  Encoder --> CipherH["impl/CipherHelpers.js"]
  CipherH --> Cipher["Cipher.js"]
  SymShared --> Shared["SharedKey.js"]
  KeyPair --> Ed["impl/ed25519.js"]
  Ed --> EdJs["impl/ed25519_js.js"]
  Ed --> EdWasm["impl/ed25519_wasm.js"]
  EdJs --> Nacl["tweetnacl（改変版）"]
  Shared --> Nacl

  Bip32 --> Bitcore(["bitcore-mnemonic"])
  Bip32 --> NodeCrypto(["Node.js crypto"])
  CT --> NodeCrypto
  Cipher --> NodeCrypto
  CipherH --> NodeCrypto
  EdWasm --> Wasm(["symbol-crypto-wasm"])
  Net --> Ripemd(["ripemd160"])
  IdGen --> Noble(["@noble/hashes"])
  SymNet --> Noble
  Merkle --> Noble
  Facade --> Noble
  Shared --> Noble

  classDef secret fill:#f8d0d0,stroke:#a33,color:#000
  classDef hash fill:#d0f0d8,stroke:#383,color:#000
  classDef gen fill:#e4e4e4,stroke:#666,color:#000
  class Encoder,Voting,KeyPair,Bip32,SymShared,Shared,CipherH,Cipher,Ed,EdJs,EdWasm,Nacl,Bitcore,NodeCrypto,Wasm secret
  class Ripemd,Noble,Merkle hash
  class Models,Desc gen
```

- `TransactionFactory`、`idGenerator`、`symbol/Network`、`merkle` から、署名と暗号化の実装へ至る経路はない。例外は、`CryptoTypes.js` を経由した `crypto` の読み込みだけである。
- `symbol/index.js` と `SymbolFacade.js` は、赤のモジュールをすべて静的に読み込む。

## 4. 機能・実装ファイル対応表

| # | 機能 | 実装 | 主な内部依存 |
| --- | --- | --- | --- |
| 1 | トランザクションモデル | `src/symbol/models.js`（自動生成）。トランザクション29クラス、埋め込み用23クラス（基底クラスを除き、アグリゲートは版ごとに数える） | `BaseValue`、`ByteArray`、`utils/` |
| 2 | トランザクションの生成 | `SymbolTransactionFactory.create`、`createEmbedded`（[`src/symbol/TransactionFactory.js:72-113`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/TransactionFactory.js#L72-L113)）、記述子からの生成（[`src/facade/SymbolFacade.js:249-284`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L249-L284)） | `RuleBasedTransactionFactory`、`idGenerator`、`symbol/Network`、モデル |
| 3 | シリアライズ・デシリアライズ | 各モデルの `serialize`、`TransactionFactory.deserialize`（[`src/symbol/models.js:11334-11420`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/models.js#L11334-L11420)） | モデル、`utils/` |
| 4 | アグリゲートの組み立て | 埋め込みトランザクションの生成は2と同じ。`transactionsHash` は `SymbolFacade.hashEmbeddedTransactions`（[`src/facade/SymbolFacade.js:379-386`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L379-L386)） | `merkle.js` の `MerkleHashBuilder`、SHA3-256 |
| 5 | トランザクションハッシュ | `SymbolFacade.hashTransaction`（[`src/facade/SymbolFacade.js:291-298`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L291-L298)） | SHA3-256、`network.generationHashSeed` |
| 6 | アドレスの生成・検証 | `Network.publicKeyToAddress`、`isValidAddress`（[`src/Network.js:68-122`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Network.js#L68-L122)）、`Address`（[`src/symbol/Network.js:37-129`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/Network.js#L37-L129)） | SHA3-256、RIPEMD-160、Base32 |
| 7 | モザイクID・ネームスペースID | `generateMosaicId`、`generateNamespaceId` など（[`src/symbol/idGenerator.js:28-114`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/idGenerator.js#L28-L114)） | SHA3-256 |
| 8 | ネットワーク情報・時刻・Deadline | `Network.MAINNET`、`TESTNET`（[`src/symbol/Network.js:179-191`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/Network.js#L179-L191)）、`NetworkTimestamp`（[`src/symbol/Network.js:13-32`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/Network.js#L13-L32)）、`SymbolFacade.now`。**Deadline専用のクラスはない** | `NetworkTimestamp.js` |
| 9 | 公開鍵・秘密鍵 | 型は `PublicKey`、`PrivateKey`（[`src/CryptoTypes.js:40-93`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/CryptoTypes.js#L40-L93)）、鍵ペアは `KeyPair`（[`src/symbol/KeyPair.js:10-51`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/KeyPair.js#L10-L51)） | `crypto`、`impl/ed25519` |
| 10 | 署名・署名検証 | `KeyPair.sign`、`Verifier.verify`（[`src/symbol/KeyPair.js:48-81`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/KeyPair.js#L48-L81)）、`SymbolFacade` の `signTransaction`、`verifyTransaction`、`cosignTransaction`（[`src/facade/SymbolFacade.js:318-372`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L318-L372)） | `impl/ed25519`（WASMまたはtweetnacl） |
| 11 | メッセージの暗号化・復号 | `MessageEncoder`（[`src/symbol/MessageEncoder.js:25-139`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/MessageEncoder.js#L25-L139)） | `SharedKey`、`CipherHelpers`、AES-GCM |
| 12 | 鍵導出・その他 | BIP32とBIP39（[`src/Bip32.js`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/Bip32.js)）、共有鍵（[`src/SharedKey.js:53-91`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/SharedKey.js#L53-L91)）、投票鍵（[`src/symbol/VotingKeysGenerator.js:11-70`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/VotingKeysGenerator.js#L11-L70)）、委任ハーベスト用の暗号化（[`src/symbol/MessageEncoder.js:99-105`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/MessageEncoder.js#L99-L105)） | `bitcore-mnemonic`、HMAC、HKDF、tweetnacl |

このほか、手数料計算、メタデータのキーと差分、モザイク制限のキー、パトリシア木の証明がある。

**SDKに存在しない機能：** ノードへの接続、REST API、WebSocket、トランザクションのアナウンス、秘密鍵の保管。

## 5. 暗号関連機能の依存関係

### 5.1 ライブラリと用途

| 処理 | ライブラリ | 秘密鍵 |
| --- | --- | --- |
| SHA3-256（アドレス、ID、トランザクションハッシュ、Merkle） | `@noble/hashes` | 不要 |
| RIPEMD-160（アドレス） | `ripemd160` | 不要 |
| Ed25519の署名検証 | WASM、または改変版tweetnacl | 不要 |
| Ed25519の鍵生成と署名 | 同上 | 必要 |
| 共有鍵の導出（Ed25519の曲線上でのDiffie-HellmanとHKDF） | 改変版tweetnacl、`@noble/hashes` | 必要 |
| AES-256-GCM（Symbol）、AES-256-CBC（NEMの旧形式） | Node.jsの `crypto` | 必要（共有鍵） |
| BIP32（HMAC-SHA512） | Node.jsの `crypto` | 必要 |
| BIP39 | `bitcore-mnemonic` | 必要 |
| 乱数 | Node.jsの `crypto` | 鍵やIVの生成に使用 |

### 5.2 ハッシュと署名・暗号化の分離

- **ソースコード上は分離されている。** ハッシュは `@noble/hashes` を各ファイルが直接使い、署名や暗号化の実装を経由しない。
- **公開APIの上では分離されていない。** エントリーポイントが1つのため、どちらか一方だけを読み込む手段がない。

### 5.3 WASMの扱い

- Ed25519は、実行時に `WebAssembly` の有無でWASM版とJavaScript版を切り替える（[`src/impl/ed25519.js:8-16`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/impl/ed25519.js#L8-L16)）。ただし両方とも静的にimportされるため、**JavaScript版を使う場合もWASMの読み込みは避けられない**。
- WASMは、読み込みを完了するまでモジュールの評価が終わらない形式で組み込まれる。公開の `symbol-sdk/symbol` を使うと、署名をしなくてもWASMが取得されることを実ブラウザで確認した。
- ネイティブアドオンへの依存はない。

### 5.4 トランザクション生成に必要な暗号処理

| 操作 | 必要な処理 |
| --- | --- |
| 転送など、ほとんどの種別の生成とシリアライズ | なし |
| モザイク定義 | SHA3-256とRIPEMD-160（署名者のアドレスからIDを自動計算、[`src/symbol/TransactionFactory.js:85-88`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/TransactionFactory.js#L85-L88)） |
| ネームスペース登録 | SHA3-256（IDを自動計算、[`src/symbol/TransactionFactory.js:81-84`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/TransactionFactory.js#L81-L84)） |
| アグリゲート | SHA3-256（埋め込みトランザクションのハッシュとMerkleルート） |
| 署名対象データの抽出 | なし（ジェネレーションハッシュとの連結だけ、[`src/facade/SymbolFacade.js:305-310`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L305-L310)） |
| トランザクションハッシュ | SHA3-256。署名と公開鍵を入力に含むため、**署名後でなければ確定しない** |

### 5.5 Facadeを経由する間接的な依存

`SymbolFacade` は、`KeyPair`、`Verifier`、`deriveSharedKey` を静的フィールドとして持つ（[`src/facade/SymbolFacade.js:166-186`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L166-L186)）。また、`SymbolAccount` が `MessageEncoder` を使う（[`src/facade/SymbolFacade.js:114-116`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/facade/SymbolFacade.js#L114-L116)）。このため、ハッシュ計算だけに使う場合も、署名と暗号化の実装が残る。これは、副作用がないと仮定した計測でも変わらなかった（7.2）。

### 5.6 署名・暗号化を読み込まずに使える公開API

**配布された状態では存在しない。** 最も小さいエントリーポイント `symbol-sdk` も、`Bip32` を通じて `bitcore-mnemonic` と `crypto` を読み込む。

## 6. 外部署名器を利用する場合の機能分類（暫定）

### 6.1 署名器について確認できたこと

| 項目 | Kusabit Wallet | SSS Extension |
| --- | --- | --- |
| 確認した資料 | `@kusabist/catapult-client` 0.1.0の型定義とガイド | 公開ソース `68a97e7a0c518029fed3f42be3f1480b87136aa3` |
| アカウント（アドレス、公開鍵） | あり | あり |
| ネットワーク情報 | ジェネレーションハッシュ、基準時刻などを返す | 種別のみ |
| トランザクション署名 | 未署名のHexを渡し、署名済みのHexを受け取る。上限64 KiB | `setTransactionByPayload` と `requestSign` |
| 連署 | 型定義に専用のメソッドがない | `requestSignCosignatureTransaction`、`requestSignWithCosignatories` |
| メッセージの暗号化・復号 | 型定義にない | `setMessage` と `requestSignEncription`、`setEncryptedMessage` と `requestSignDecription` |
| アナウンス | しない | 確認していない |

今回は型定義とソースを読んだだけで、実機では動かしていない。SSSの連署と暗号化が、SDK v3で作ったデータと互換かどうかも未確認である。

### 6.2 分類

次の仮定を置く。

- 仮定1：署名器は、シリアライズ済みの未署名トランザクションを受け取り、署名済みのペイロードを返す。
- 仮定2：秘密鍵は署名器だけが保持し、Webアプリケーションには渡らない。
- 仮定3：署名器の連署や暗号化の機能は、署名器によって有無が異なる。

| 機能 | 暫定分類 | 理由と成立条件 |
| --- | --- | --- |
| トランザクションモデル、生成、シリアライズ | ブラウザウォレット側で必要 | 仮定1により、署名器へ渡すデータをアプリケーションが作る |
| デシリアライズ | ブラウザウォレット側で必要 | 署名器から返った結果が、依頼した内容と同じかを確かめる |
| アグリゲートの組み立て（Merkleハッシュ） | ブラウザウォレット側で必要 | 署名前に `transactionsHash` を確定させる |
| アドレスの生成・検証 | ブラウザウォレット側で必要 | 送金先の入力検査に使う |
| ネットワーク情報、時刻 | ブラウザウォレット側で必要 | 期限とネットワーク種別の設定に使う |
| トランザクションハッシュ | ブラウザウォレット側で必要 | 状態の追跡とハッシュロックに使う。ハッシュを返す署名器でも、確認のため計算できることが望ましい（評価） |
| 手数料計算 | ブラウザウォレット側で必要 | 署名前に手数料を確定させる |
| モザイクID・ネームスペースID、メタデータ、制限のキー | ウォレットの提供機能によって必要 | 定義や登録、別名の入力を扱う場合。現在の `TransactionFactory` はID生成に依存している |
| 署名検証（`Verifier`） | ウォレットの提供機能によって必要 | 返された署名や、他者の連署をアプリケーションで検証する場合。秘密鍵は不要 |
| Merkle証明、パトリシア木の証明 | ウォレットの提供機能によって必要 | ノードの応答を検証する場合 |
| トランザクションへの署名 | 外部署名器側で実施可能 | 確認した両方の署名器が提供している |
| 連署 | 判断保留 | 署名器によって有無が異なる。Kusabit Walletでの方法を確認する必要がある |
| メッセージの暗号化・復号 | 判断保留 | 秘密鍵が必要なため、仮定2のもとではアプリケーション側で実行できない。署名器が対応しなければ機能自体を提供できない |
| 委任ハーベスト用の暗号化 | 判断保留 | 一時的な鍵で暗号化するため、利用者の主鍵は不要（[`src/symbol/MessageEncoder.js:99-105`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/symbol/MessageEncoder.js#L99-L105)）。ただし、リモート鍵とVRF鍵の秘密鍵を扱う |
| 鍵ペアの生成、BIP32・BIP39 | 不要 | 仮定2による。アカウント作成や復元をアプリケーション側で行う場合は必要になる |
| 投票鍵の生成 | 不要 | ノード運営者向けの機能である（評価） |
| NEM向けの機能 | 不要 | Symbolだけを対象とする場合 |

## 7. バンドルサイズの計測結果

### 7.1 計測方法

- 3種類のバンドラー（webpack 5.114.5、esbuild 0.28.2、rolldown 1.6.0）で、同じエントリーコードを本番設定でビルドした。主な結果には、公式が設定を案内しているwebpackを使う。
- 各エントリーは、入力を実行時に受け取り、計算結果を返す。これにより、使っているコードが定数化や除去で消えることを防いだ。
- **生成した全120バンドルをChromium 156で実行し、SDKを使うバンドルの結果が、Node.jsで実行した公式SDKの結果とすべて一致することを確認した。** 乱数を使うメッセージ暗号化だけは、復号した内容の一致で確認した。
- 圧縮はgzipがレベル9、Brotliが品質11である。単位はKiB（1,024バイト）。

パッケージの扱いは3通りで比べた。

| 条件 | 内容 |
| --- | --- |
| 配布版 | 配布されたままのパッケージ |
| 副作用なしと仮定 | SDKの `src` に副作用がないと、バンドラーの設定で指定する。SDKのコードは変えない |
| さらに `crypto` を除外 | 上記に加え、Node.jsの `crypto` を、呼び出すと失敗する空のモジュールに置き換える |

### 7.2 結果（webpack、gzip、KiB）

WASMは別ファイルで、読み込まれる場合は263.7 KiB（圧縮前556.7、Brotli 189.1）が加わる。◯はWASMが読み込まれることを示す。

| 使い方 | 配布版 | WASM | 副作用なしと仮定 | WASM | `crypto` も除外 | WASM |
| --- | ---: | :---: | ---: | :---: | ---: | :---: |
| SDK未使用 | 0.1 | － | 0.1 | － | | |
| 3つのエントリーポイントすべて | 463.3 | ◯ | 463.2 | ◯ | | |
| `symbol-sdk/symbol` 全体 | 451.7 | ◯ | 215.3 | ◯ | | |
| `symbol-sdk` の `PublicKey` と `utils` | 412.7 | － | 1.1 | － | 1.2 | － |
| `SymbolFacade`（作成、ハッシュ、署名対象の抽出） | 449.8 | ◯ | 213.0 | ◯ | 63.1 | ◯ |
| `SymbolFacade`（上記と署名） | 449.8 | ◯ | 213.0 | ◯ | | |
| `SymbolTransactionFactory` | 447.1 | ◯ | 49.0 | － | 49.1 | － |
| `models` のみ | 441.7 | ◯ | 15.3 | － | 15.3 | － |
| アドレスとID生成 | 441.9 | ◯ | 44.5 | － | 44.6 | － |
| `KeyPair` と `MessageEncoder` | 443.2 | ◯ | 189.7 | ◯ | | |

次は、公開されていない内部ファイルを直接読み込んだ場合である。現状では利用者が選べない構成で、モジュールを抽出できた場合の見積もりとして計測した。

| 使い方（内部ファイル） | 圧縮前 | gzip | Brotli | WASM |
| --- | ---: | ---: | ---: | :---: |
| `symbol/models.js` のみ | 167.9 | 15.3 | 11.9 | － |
| アドレスとID生成 | 266.2 | 44.5 | 37.5 | － |
| `TransactionFactory` | 291.6 | 49.0 | 41.0 | － |
| `TransactionFactory`、Merkle、SHA3-256 | 292.2 | 49.2 | 41.1 | － |
| 上記と署名検証 | 319.2 | 59.3 | 49.0 | ◯ |

- 配布版では、何を使ってもgzipで約410〜460 KiBになる。**配布された状態のTree Shakingは、ほとんど効果がない。**
- バンドラーによる傾向の差はなかった。配布版の `SymbolFacade` は、esbuildで471.9、rolldownで449.2である。
- 全結果は [sizes.md](../benchmarks/bundle-size/results/sizes.md)、機械処理用のデータは [sizes.json](../benchmarks/bundle-size/results/sizes.json) にある。

### 7.3 内訳と重量化の要因

配布版で `SymbolFacade` を使った場合の内訳を示す（webpack、圧縮前、合計1,596.4 KiB）。

| 分類 | KiB | 割合 |
| --- | ---: | ---: |
| `bitcore-mnemonic` とその依存（単語リスト、`bitcore-lib`、`unorm`、`lodash`、`assert` など） | 696.6 | 43.6% |
| `crypto-browserify`、`bn.js`、`elliptic` など | 514.8 | 32.2% |
| Symbolのモデル（自動生成） | 179.1 | 11.2% |
| RIPEMD-160、`Buffer`、`stream` などの互換コード | 122.0 | 7.6% |
| エントリーとバンドラーのコード | 32.2 | 2.0% |
| SDKのその他 | 18.2 | 1.1% |
| `@noble/hashes` | 16.6 | 1.0% |
| SDKの署名・鍵・暗号化 | 13.8 | 0.9% |
| WASMの接続コード | 3.1 | 0.2% |

条件を段階的に変えたときの差から、圧縮後の影響を見積もると次のようになる。

| 段階 | gzip | 減少 | 主に除かれるもの |
| --- | ---: | ---: | --- |
| 配布版の `SymbolFacade` | 449.8 | | |
| 副作用なしと仮定 | 213.0 | −236.8（53%） | `bitcore-mnemonic` とその依存 |
| `crypto` も除外 | 63.1 | −149.9（33%） | `crypto-browserify` とその依存 |

仮説に対する評価は次のとおり。

- **「暗号処理が重量化の主因である」は、部分的に正しい。** 主因は、BIP39、およびAESやHMACのためのNode.js互換ライブラリである。SDK自身の署名コードとハッシュ関数は小さい。一方、署名用のWASM（gzipで263.7 KiB）は無視できない。
- **暗号処理以外の要因もある。** 必要な機能だけに絞った場合は、自動生成モデルが圧縮前で最大（`TransactionFactory` の291.6 KiBのうち177.3 KiB）になる。ただし繰り返しが多く、`models.js` だけを使うバンドルはgzipで15.3 KiBに縮む。
- RIPEMD-160は小さな処理だが、`stream` や `Buffer` の互換コードを伴い、圧縮前で85.8 KiBを占める。

モデルを1種類だけ使っても、`models.js` のほぼ全体（圧縮前162.7 KiB）が残る。

- `TransactionFactory` を使う場合は、全クラスを実行時に列挙しているため、静的に除去できない（[`src/RuleBasedTransactionFactory.js:203-209`](https://github.com/symbol/symbol/blob/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript/src/RuleBasedTransactionFactory.js#L203-L209)）。
- モデルを直接使う場合は、`static TYPE_HINTS = { ...Transaction.TYPE_HINTS }` のような静的フィールドの式を、バンドラーが副作用なしと判断できないことが原因と**推測**する。

### 7.4 参考：配布済みのブラウザ用バンドル

| ファイル | 圧縮前 | gzip | Brotli |
| --- | ---: | ---: | ---: |
| `dist/bundle.web.js` | 3,710.7 | 742.0 | 508.0 |
| 同梱のWASM | 731.1 | 335.8 | 229.4 |

最小化されていないため、自分でバンドルする場合より大きい。同梱のWASMは、`symbol-crypto-wasm-web` 0.1.1（556.7 KiB）とも異なる。

### 7.5 計測の限界

- **`bn.js` の重複を含む。** npmの配置の都合で、`bn.js` が8個（3つの版）含まれ、圧縮前で約338 KiBを占める。パッケージマネージャーや他の依存によって、圧縮前のサイズは変わる。圧縮後の影響は小さくなると推測する。
- 「副作用なしと仮定」は、全シナリオの動作を確認したが、公式が保証する条件ではない。
- 内部ファイルの計測には、署名対象の抽出や `hashTransaction` など、`SymbolFacade` にしかない小さな処理を含まない。
- 読み込み時間、初期化時間、メモリは計測していない（STEP 3の範囲）。

## 8. 機能分離方式の比較

採用方式は決定しない。サイズはwebpack、gzip、署名検証を含まない構成での実測値で、「見込み」とある箇所は評価である。

| 案 | 技術的な成立性 | サイズの目安 |
| --- | --- | --- |
| A：そのまま利用 | 成立する。READMEにない設定の追加が必要 | 449.8 KiB ＋ WASM 263.7 KiB |
| B：公開APIとTree Shaking | 配布された状態では効果がない。利用側で副作用なしと指定すれば成立する | 生成とシリアライズだけなら49.0 KiB。`SymbolFacade` のハッシュ計算も使うと213.0 KiB ＋ WASM |
| C：必要なモジュールを抽出 | 成立する。必要なモジュールは署名の実装に依存していない | 49.2 KiB |
| D：フォークして分離 | 成立する。Facadeの分割、`exports` の追加、`sideEffects` の宣言が主な変更になる | Cと同程度の見込み |
| E：スキーマや生成モデルから構築 | 成立する見込み。スキーマからモデルを再生成できることは確認した | モデルだけで15.3 KiB。全体は未計測 |

| 観点 | A | B | C | D | E |
| --- | --- | --- | --- | --- | --- |
| 公式実装との互換性 | 同一 | 同一のコード | 抽出した範囲は同一のコード | 変更箇所の検証が必要 | 手書き部分の検証が必要 |
| 保守性 | 負担が最も小さい | バンドラーの設定を保守する | 抽出の手順と差分を保守する | 上流の変更を継続して取り込む | 手書き部分をすべて保守する |
| セキュリティ | 公式の修正をそのまま受け取れる。不要な依存の脆弱性対応も必要 | Aと同じ。使わないコードは減る | 依存は減る。修正の取り込みは自分の責任 | 同左 | 同左。独自実装の誤りが加わる |
| プロトコル更新への追従 | 更新するだけ | 更新するだけ。設定の再確認が必要 | 再抽出が必要 | マージが必要 | モデルは再生成できる。ファクトリーなどは手作業 |
| 実装工数（相対評価） | 最小 | 小 | 中 | 中〜大 | 大 |
| ライセンス上の制約 | 通常の利用 | 通常の利用 | 著作権表示の保持。本文の不足を確認する必要がある | 同左 | スキーマと生成器の条件の確認が必要 |

比較に関係する事実を補足する。

- **B案の制約：** 設定は最終的なアプリケーションのバンドラーに必要で、SDKを内部で使うライブラリからは利用者に強制できない。また、`MerkleHashBuilder` が公開されていないため、アグリゲートのハッシュ計算には `SymbolFacade` が必要になる。
- **C・D案の課題：** `CryptoTypes.js` が `crypto` を、`Network.js` が `Buffer` と `ripemd160` を必要とする。無変更で抽出しても、互換コードは残る。なお `@noble/hashes` 2.3.0にはRIPEMD-160の実装（`legacy.js`）が含まれている。
- **更新頻度：** `src/symbol/models.js` は、2023年以降に5回変更されている。このうちスキーマの変更を伴うのは、アグリゲートv3の追加（2025年9月）である。
- **公式への提案：** D案の変更のうち、`sideEffects` の宣言や `exports` の追加は、公式へ提案することも考えられる。受け入れられるかは不明である。

## 9. 未解決事項・追加調査事項

この表は、STEP 1の終了時点のものである。U2、U3、U4、U9のその後は [STEP 2 機能分類](feature-classification.md) の9章と10章に示す。また、6章で確認したSSSの公開ソースは、配布版より古いことがSTEP 2で分かった。

| ID | 事項 | 影響 |
| --- | --- | --- |
| U1 | SDK、スキーマ、WASMパッケージのライセンス条件を、公式へ確認する | C、D、E案 |
| U2 | Kusabit Walletでの連署の方法 | 6章の分類、必要な機能 |
| U3 | メッセージの暗号化・復号を、ウォレットの提供機能に含めるか | 6章の分類 |
| U4 | SSSの連署と暗号化が、SDK v3のデータと互換か | 6章の分類 |
| U5 | 署名検証をアプリケーション側で行うか。行う場合、WASMを避けられるか | サイズ（WASMは263.7 KiB） |
| U6 | 「副作用なし」の指定が、すべての機能で安全か。公式が宣言を受け入れるか | B、D案 |
| U7 | 読み込み時間、初期化時間、メモリ、スマートフォンでの性能 | STEP 3 |
| U8 | 使うトランザクション種別だけに絞ったモデルのサイズ | E案 |
| U9 | 派生版 `@nemnesia/symbol-sdk` を比較対象に含めるか（今回は対象外とし、計測していない） | 方式の比較 |

## 10. 参照した資料

| 資料 | 版 |
| --- | --- |
| [symbol/symbol](https://github.com/symbol/symbol/tree/7c5bd51293c1202701d10daf2afcb6c060e45c30/sdk/javascript) の `sdk/javascript`、`catbuffer` | `7c5bd51293c1202701d10daf2afcb6c060e45c30` |
| [symbol-sdk](https://www.npmjs.com/package/symbol-sdk/v/3.3.3)（npm） | 3.3.3 |
| [symbol-crypto-wasm-web](https://www.npmjs.com/package/symbol-crypto-wasm-web/v/0.1.1)、[symbol-crypto-wasm-node](https://www.npmjs.com/package/symbol-crypto-wasm-node/v/0.1.1)（npm） | 0.1.1 |
| [@kusabist/catapult-client](https://www.npmjs.com/package/@kusabist/catapult-client/v/0.1.0)（npm） | 0.1.0 |
| [SSS-Extension](https://github.com/SafelySignSymbol/SSS-Extension/blob/68a97e7a0c518029fed3f42be3f1480b87136aa3/src/inject_scripts/index.ts#L80-L99) | `68a97e7a0c518029fed3f42be3f1480b87136aa3` |

主要なソースファイルと行番号は、各章のリンクに示した。

## 11. 計測の再現手順

計測用のコードは [benchmarks/bundle-size/](../benchmarks/bundle-size/README.md) に隔離してあり、依存の版は `package-lock.json` で固定している。

計測環境：Linux（WSL2）、Node.js 26.12.1、npm 12.2.1、Chromium 156.0.8078.4（ヘッドレス）。

```sh
cd benchmarks/bundle-size
npm ci --ignore-scripts
node build.mjs
CHROMIUM_PATH=/path/to/chromium node verify.mjs
node report.mjs
```

モデルの再生成は、対象コミットの `sdk/javascript` で次のように確認できる。Pythonの `lark` 1.3.1と `PyYAML` 6.0.3が必要である。

```sh
bash scripts/run_catbuffer_generator.sh dryrun
bash scripts/run_catbuffer_generator_ts.sh dryrun
```

今回は、このスクリプトが呼び出す `catparser` を直接実行し、出力を `cmp` で比較した。
