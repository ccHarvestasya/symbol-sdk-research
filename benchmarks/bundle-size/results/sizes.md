# バンドルサイズの計測結果（自動生成）

`report.mjs` の出力。単位はKiB（1,024バイト）。WASMの列は圧縮前 / gzip / Brotli。

## webpack / published

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| baseline | SDK未使用 | 0.1 | 0.1 | 0.1 | なし |
| pub-all | 3つの公開エントリーポイントをすべて保持 | 1690.0 | 463.3 | 301.7 | 556.7 / 263.7 / 189.1 |
| pub-symbol-all | symbol-sdk/symbol の全exportを保持 | 1606.1 | 451.7 | 294.4 | 556.7 / 263.7 / 189.1 |
| pub-core | symbol-sdk の PublicKey と utils のみ | 1353.5 | 412.7 | 264.1 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 1596.4 | 449.8 | 292.6 | 556.7 / 263.7 / 189.1 |
| pub-facade-sign | SymbolFacade（上記と秘密鍵での署名） | 1596.4 | 449.8 | 292.3 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 1559.8 | 441.7 | 286.1 | 556.7 / 263.7 / 189.1 |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 1587.5 | 447.1 | 290.0 | 556.7 / 263.7 / 189.1 |
| pub-address-id | アドレスとID生成 | 1560.6 | 441.9 | 286.3 | 556.7 / 263.7 / 189.1 |
| pub-message | KeyPair と MessageEncoder | 1564.6 | 443.2 | 287.2 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 167.9 | 15.3 | 11.9 | なし |
| int-tx | TransactionFactory | 291.6 | 49.0 | 41.0 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 292.2 | 49.2 | 41.1 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 319.2 | 59.3 | 49.0 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 266.2 | 44.5 | 37.5 | なし |

## webpack / assume-pure

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| baseline | SDK未使用 | 0.1 | 0.1 | 0.1 | なし |
| pub-all | 3つの公開エントリーポイントをすべて保持 | 1690.8 | 463.2 | 301.6 | 556.7 / 263.7 / 189.1 |
| pub-symbol-all | symbol-sdk/symbol の全exportを保持 | 863.8 | 215.3 | 120.0 | 556.7 / 263.7 / 189.1 |
| pub-core | symbol-sdk の PublicKey と utils のみ | 2.3 | 1.1 | 1.0 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 853.3 | 213.0 | 117.9 | 556.7 / 263.7 / 189.1 |
| pub-facade-sign | SymbolFacade（上記と秘密鍵での署名） | 853.3 | 213.0 | 117.9 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 167.9 | 15.3 | 11.9 | なし |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 291.6 | 49.0 | 41.0 | なし |
| pub-address-id | アドレスとID生成 | 266.2 | 44.5 | 37.5 | なし |
| pub-message | KeyPair と MessageEncoder | 649.0 | 189.7 | 99.9 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 167.9 | 15.3 | 11.9 | なし |
| int-tx | TransactionFactory | 291.6 | 49.0 | 41.0 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 292.2 | 49.2 | 41.1 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 319.4 | 59.4 | 49.1 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 266.2 | 44.5 | 37.5 | なし |

## webpack / no-crypto

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| pub-core | symbol-sdk の PublicKey と utils のみ | 2.4 | 1.2 | 1.0 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 331.7 | 63.1 | 52.4 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 167.9 | 15.3 | 11.9 | なし |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 291.7 | 49.1 | 41.1 | なし |
| pub-address-id | アドレスとID生成 | 266.3 | 44.6 | 37.6 | なし |
| int-models | symbol/models.js のみ | 167.9 | 15.3 | 11.9 | なし |
| int-tx | TransactionFactory | 291.7 | 49.1 | 41.1 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 292.3 | 49.3 | 41.1 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 319.5 | 59.5 | 49.1 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 266.3 | 44.6 | 37.6 | なし |

## esbuild / published

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| baseline | SDK未使用 | 0.2 | 0.2 | 0.2 | なし |
| pub-all | 3つの公開エントリーポイントをすべて保持 | 1904.5 | 486.3 | 330.2 | 556.7 / 263.7 / 189.1 |
| pub-symbol-all | symbol-sdk/symbol の全exportを保持 | 1822.1 | 474.8 | 323.6 | 556.7 / 263.7 / 189.1 |
| pub-core | symbol-sdk の PublicKey と utils のみ | 1572.0 | 436.5 | 293.8 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 1808.9 | 471.9 | 321.0 | 556.7 / 263.7 / 189.1 |
| pub-facade-sign | SymbolFacade（上記と秘密鍵での署名） | 1808.9 | 471.9 | 320.8 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 1796.4 | 467.8 | 317.3 | 556.7 / 263.7 / 189.1 |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 1801.5 | 469.6 | 318.9 | 556.7 / 263.7 / 189.1 |
| pub-address-id | アドレスとID生成 | 1778.3 | 465.3 | 315.7 | 556.7 / 263.7 / 189.1 |
| pub-message | KeyPair と MessageEncoder | 1781.3 | 466.2 | 316.2 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 169.6 | 14.8 | 11.5 | なし |
| int-tx | TransactionFactory | 296.4 | 50.8 | 42.6 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 297.0 | 51.0 | 42.7 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 318.9 | 59.4 | 49.4 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 273.3 | 46.6 | 39.2 | なし |

## esbuild / assume-pure

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| baseline | SDK未使用 | 0.2 | 0.2 | 0.2 | なし |
| pub-all | 3つの公開エントリーポイントをすべて保持 | 1904.5 | 486.3 | 330.1 | 556.7 / 263.7 / 189.1 |
| pub-symbol-all | symbol-sdk/symbol の全exportを保持 | 879.2 | 222.7 | 130.4 | 556.7 / 263.7 / 189.1 |
| pub-core | symbol-sdk の PublicKey と utils のみ | 2.5 | 1.2 | 1.1 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 866.2 | 220.0 | 128.0 | 556.7 / 263.7 / 189.1 |
| pub-facade-sign | SymbolFacade（上記と秘密鍵での署名） | 866.1 | 220.0 | 127.9 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 188.3 | 17.7 | 13.6 | なし |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 296.4 | 50.8 | 42.6 | なし |
| pub-address-id | アドレスとID生成 | 273.3 | 46.7 | 39.3 | なし |
| pub-message | KeyPair と MessageEncoder | 665.2 | 198.0 | 111.5 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 169.6 | 14.8 | 11.5 | なし |
| int-tx | TransactionFactory | 296.4 | 50.8 | 42.6 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 297.0 | 51.0 | 42.7 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 318.9 | 59.3 | 49.3 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 273.3 | 46.6 | 39.2 | なし |

## esbuild / no-crypto

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| pub-core | symbol-sdk の PublicKey と utils のみ | 2.7 | 1.3 | 1.2 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 330.3 | 63.5 | 52.6 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 188.3 | 17.7 | 13.6 | なし |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 296.6 | 50.9 | 42.6 | なし |
| pub-address-id | アドレスとID生成 | 273.5 | 46.8 | 39.3 | なし |
| int-models | symbol/models.js のみ | 169.6 | 14.8 | 11.5 | なし |
| int-tx | TransactionFactory | 296.5 | 50.9 | 42.6 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 297.1 | 51.1 | 42.7 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 319.0 | 59.4 | 49.4 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 273.4 | 46.7 | 39.3 | なし |

## rolldown / published

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| baseline | SDK未使用 | 0.1 | 0.1 | 0.1 | なし |
| pub-all | 3つの公開エントリーポイントをすべて保持 | 1692.9 | 460.5 | 300.3 | 556.7 / 263.7 / 189.1 |
| pub-symbol-all | symbol-sdk/symbol の全exportを保持 | 1610.7 | 450.7 | 293.8 | 556.7 / 263.7 / 189.1 |
| pub-core | symbol-sdk の PublicKey と utils のみ | 1363.5 | 411.5 | 265.4 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 1597.7 | 449.2 | 291.6 | 556.7 / 263.7 / 189.1 |
| pub-facade-sign | SymbolFacade（上記と秘密鍵での署名） | 1598.0 | 446.8 | 291.3 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 1556.5 | 436.2 | 283.3 | 556.7 / 263.7 / 189.1 |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 1580.2 | 442.8 | 286.9 | 556.7 / 263.7 / 189.1 |
| pub-address-id | アドレスとID生成 | 1557.6 | 436.4 | 283.3 | 556.7 / 263.7 / 189.1 |
| pub-message | KeyPair と MessageEncoder | 1570.4 | 440.9 | 286.8 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 168.5 | 14.5 | 11.3 | なし |
| int-tx | TransactionFactory | 292.4 | 48.3 | 40.3 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 293.0 | 48.4 | 40.4 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 314.6 | 56.6 | 46.9 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 269.3 | 43.8 | 37.0 | なし |

## rolldown / assume-pure

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| baseline | SDK未使用 | 0.1 | 0.1 | 0.1 | なし |
| pub-all | 3つの公開エントリーポイントをすべて保持 | 1692.9 | 460.5 | 300.3 | 556.7 / 263.7 / 189.1 |
| pub-symbol-all | symbol-sdk/symbol の全exportを保持 | 862.9 | 212.5 | 118.5 | 556.7 / 263.7 / 189.1 |
| pub-core | symbol-sdk の PublicKey と utils のみ | 2.3 | 1.1 | 1.0 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 849.9 | 209.7 | 116.1 | 556.7 / 263.7 / 189.1 |
| pub-facade-sign | SymbolFacade（上記と秘密鍵での署名） | 850.2 | 209.2 | 116.1 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 168.5 | 14.5 | 11.3 | なし |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 292.4 | 48.3 | 40.5 | なし |
| pub-address-id | アドレスとID生成 | 269.3 | 43.9 | 37.1 | なし |
| pub-message | KeyPair と MessageEncoder | 650.7 | 187.9 | 99.9 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 168.5 | 14.5 | 11.3 | なし |
| int-tx | TransactionFactory | 292.4 | 48.3 | 40.3 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 293.0 | 48.4 | 40.4 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 314.6 | 56.6 | 46.9 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 269.3 | 43.8 | 37.0 | なし |

## rolldown / no-crypto

| シナリオ | 内容 | JS | gzip | Brotli | WASM |
| --- | --- | ---: | ---: | ---: | ---: |
| pub-core | symbol-sdk の PublicKey と utils のみ | 2.5 | 1.2 | 1.1 | なし |
| pub-facade | SymbolFacade（作成・ハッシュ・署名対象の抽出） | 326.1 | 60.9 | 50.3 | 556.7 / 263.7 / 189.1 |
| pub-models | models のみ（転送の組み立てとシリアライズ） | 168.5 | 14.5 | 11.3 | なし |
| pub-tx | SymbolTransactionFactory（作成・シリアライズ・復元） | 292.6 | 48.6 | 40.5 | なし |
| pub-address-id | アドレスとID生成 | 269.5 | 44.2 | 37.1 | なし |
| int-models | symbol/models.js のみ | 168.5 | 14.5 | 11.3 | なし |
| int-tx | TransactionFactory | 292.5 | 48.4 | 40.5 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 293.0 | 48.6 | 40.6 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 314.7 | 57.2 | 47.1 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 269.3 | 44.0 | 37.2 | なし |

## 内訳: webpack / published（圧縮前）

| シナリオ | @noble/hashes | RIPEMD-160、Buffer、streamなどの互換コード | SDK: NEMモデル（自動生成） | SDK: Symbolモデル（自動生成） | SDK: その他 | SDK: 署名・鍵・暗号化 | SDK: 記述子（自動生成） | WASMの接続コード | bitcore-mnemonicとその依存 | crypto-browserify・bn.js・ellipticなど | エントリーとバンドラーのコード |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pub-all | 16.7 | 122.0 | 66.5 | 179.3 | 27.5 | 17.6 | 10.0 | 3.1 | 696.6 | 514.9 | 35.8 |
| pub-symbol-all | 16.6 | 122.0 | 0.0 | 179.1 | 22.2 | 14.5 | 6.5 | 3.1 | 696.6 | 514.8 | 30.8 |
| pub-core | 0.0 | 122.1 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 696.7 | 514.6 | 18.0 |
| pub-facade | 16.6 | 122.0 | 0.0 | 179.1 | 18.2 | 13.8 | 0.0 | 3.1 | 696.6 | 514.8 | 32.2 |
| pub-facade-sign | 16.6 | 122.0 | 0.0 | 179.1 | 18.2 | 13.8 | 0.0 | 3.1 | 696.6 | 514.8 | 32.2 |
| pub-models | 16.6 | 122.0 | 0.0 | 164.0 | 9.2 | 10.1 | 0.0 | 2.6 | 696.6 | 514.8 | 23.8 |
| pub-tx | 16.6 | 122.0 | 0.0 | 178.7 | 14.6 | 10.1 | 0.0 | 2.6 | 696.6 | 514.8 | 31.5 |
| pub-address-id | 16.6 | 122.0 | 0.0 | 164.0 | 10.1 | 10.1 | 0.0 | 2.6 | 696.6 | 514.8 | 23.7 |
| pub-message | 16.6 | 122.0 | 0.0 | 164.3 | 9.4 | 13.6 | 0.0 | 3.1 | 696.6 | 514.8 | 24.1 |
| int-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 |
| int-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.4 |
| int-tx-hash | 5.8 | 85.8 | 0.0 | 177.4 | 14.7 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 |
| int-tx-hash-verify | 12.0 | 85.6 | 0.0 | 178.5 | 14.8 | 10.2 | 0.0 | 3.1 | 0.0 | 0.0 | 14.9 |
| int-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 2.0 |

## 内訳: webpack / assume-pure（圧縮前）

| シナリオ | @noble/hashes | RIPEMD-160、Buffer、streamなどの互換コード | SDK: NEMモデル（自動生成） | SDK: Symbolモデル（自動生成） | SDK: その他 | SDK: 署名・鍵・暗号化 | SDK: 記述子（自動生成） | WASMの接続コード | bitcore-mnemonicとその依存 | crypto-browserify・bn.js・ellipticなど | エントリーとバンドラーのコード |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pub-all | 16.7 | 122.0 | 66.5 | 179.3 | 27.5 | 17.6 | 10.0 | 3.1 | 696.6 | 514.9 | 36.6 |
| pub-symbol-all | 16.6 | 121.5 | 0.0 | 178.6 | 22.2 | 14.4 | 6.5 | 3.1 | 0.0 | 472.0 | 29.1 |
| pub-core | 0.0 | 0.0 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 |
| pub-facade | 16.6 | 121.5 | 0.0 | 178.6 | 18.2 | 13.7 | 0.0 | 3.1 | 0.0 | 471.8 | 29.8 |
| pub-facade-sign | 16.6 | 121.5 | 0.0 | 178.6 | 18.2 | 13.7 | 0.0 | 3.1 | 0.0 | 471.8 | 29.8 |
| pub-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 |
| pub-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.4 |
| pub-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 2.0 |
| pub-message | 16.6 | 121.4 | 0.0 | 0.0 | 1.9 | 13.5 | 0.0 | 3.1 | 0.0 | 471.9 | 20.7 |
| int-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 |
| int-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.4 |
| int-tx-hash | 5.8 | 85.8 | 0.0 | 177.4 | 14.7 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 |
| int-tx-hash-verify | 12.0 | 85.6 | 0.0 | 178.5 | 14.8 | 10.2 | 0.0 | 3.1 | 0.0 | 0.0 | 15.2 |
| int-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 2.0 |

## 内訳: webpack / no-crypto（圧縮前）

| シナリオ | @noble/hashes | RIPEMD-160、Buffer、streamなどの互換コード | SDK: NEMモデル（自動生成） | SDK: Symbolモデル（自動生成） | SDK: その他 | SDK: 署名・鍵・暗号化 | SDK: 記述子（自動生成） | WASMの接続コード | bitcore-mnemonicとその依存 | crypto-browserify・bn.js・ellipticなど | エントリーとバンドラーのコード |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pub-core | 0.0 | 0.0 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.2 |
| pub-facade | 16.6 | 85.6 | 0.0 | 178.5 | 18.2 | 13.6 | 0.0 | 3.1 | 0.0 | 0.0 | 16.0 |
| pub-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 |
| pub-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 |
| pub-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 2.1 |
| int-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 |
| int-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 |
| int-tx-hash | 5.8 | 85.8 | 0.0 | 177.4 | 14.7 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 8.6 |
| int-tx-hash-verify | 12.0 | 85.6 | 0.0 | 178.5 | 14.8 | 10.2 | 0.0 | 3.1 | 0.0 | 0.0 | 15.2 |
| int-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 2.1 |
