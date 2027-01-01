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
| pub-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 1596.9 | 450.0 | 292.8 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 167.9 | 15.3 | 11.9 | なし |
| int-tx | TransactionFactory | 291.6 | 49.0 | 41.0 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 292.2 | 49.2 | 41.1 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 319.2 | 59.3 | 49.0 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 266.2 | 44.5 | 37.5 | なし |
| int-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 850.2 | 212.2 | 117.2 | 556.7 / 263.7 / 189.1 |
| fork-symbol-all | 派生版: ./symbol の全exportを保持 | 249.4 | 38.2 | 30.5 | なし |
| fork-core | 派生版: PublicKey と utils のみ | 2.3 | 1.1 | 1.0 | なし |
| fork-facade | 派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出） | 235.1 | 35.4 | 28.3 | なし |
| fork-facade-sign | 派生版: SymbolFacade（上記と秘密鍵での署名） | 235.3 | 35.8 | 28.2 | なし |
| fork-models | 派生版: models のみ | 196.1 | 26.6 | 20.8 | なし |
| fork-tx | 派生版: SymbolTransactionFactory | 222.4 | 31.4 | 24.7 | なし |
| fork-address-id | 派生版: アドレスとID生成 | 197.1 | 27.2 | 21.2 | なし |
| fork-message | 派生版: KeyPair と MessageEncoder（Web Crypto） | 205.4 | 29.8 | 23.6 | なし |
| fork-wallet | 派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 235.7 | 35.9 | 28.3 | なし |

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
| pub-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 853.8 | 213.2 | 117.9 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 167.9 | 15.3 | 11.9 | なし |
| int-tx | TransactionFactory | 291.6 | 49.0 | 41.0 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 292.2 | 49.2 | 41.1 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 319.4 | 59.4 | 49.1 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 266.2 | 44.5 | 37.5 | なし |
| int-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 850.4 | 212.2 | 117.0 | 556.7 / 263.7 / 189.1 |
| fork-symbol-all | 派生版: ./symbol の全exportを保持 | 249.4 | 38.2 | 30.5 | なし |
| fork-core | 派生版: PublicKey と utils のみ | 2.3 | 1.1 | 1.0 | なし |
| fork-facade | 派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出） | 235.3 | 35.5 | 28.2 | なし |
| fork-facade-sign | 派生版: SymbolFacade（上記と秘密鍵での署名） | 235.3 | 35.5 | 28.2 | なし |
| fork-models | 派生版: models のみ | 167.9 | 15.3 | 11.9 | なし |
| fork-tx | 派生版: SymbolTransactionFactory | 207.6 | 25.6 | 20.3 | なし |
| fork-address-id | 派生版: アドレスとID生成 | 182.1 | 21.0 | 16.8 | なし |
| fork-message | 派生版: KeyPair と MessageEncoder（Web Crypto） | 32.5 | 12.3 | 10.3 | なし |
| fork-wallet | 派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 235.7 | 35.6 | 28.3 | なし |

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
| pub-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 1809.4 | 472.1 | 321.0 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 169.6 | 14.8 | 11.5 | なし |
| int-tx | TransactionFactory | 296.4 | 50.8 | 42.6 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 297.0 | 51.0 | 42.7 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 318.9 | 59.4 | 49.4 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 273.3 | 46.6 | 39.2 | なし |
| int-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 863.6 | 219.1 | 127.2 | 556.7 / 263.7 / 189.1 |
| fork-symbol-all | 派生版: ./symbol の全exportを保持 | 248.1 | 38.3 | 30.5 | なし |
| fork-core | 派生版: PublicKey と utils のみ | 2.5 | 1.2 | 1.1 | なし |
| fork-facade | 派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出） | 235.1 | 35.4 | 28.1 | なし |
| fork-facade-sign | 派生版: SymbolFacade（上記と秘密鍵での署名） | 235.0 | 35.7 | 28.0 | なし |
| fork-models | 派生版: models のみ | 222.5 | 31.3 | 24.6 | なし |
| fork-tx | 派生版: SymbolTransactionFactory | 227.6 | 33.0 | 26.0 | なし |
| fork-address-id | 派生版: アドレスとID生成 | 204.4 | 28.9 | 22.7 | なし |
| fork-message | 派生版: KeyPair と MessageEncoder（Web Crypto） | 207.5 | 29.8 | 23.5 | なし |
| fork-wallet | 派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 235.5 | 35.8 | 28.2 | なし |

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
| pub-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 866.6 | 220.2 | 128.1 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 169.6 | 14.8 | 11.5 | なし |
| int-tx | TransactionFactory | 296.4 | 50.8 | 42.6 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 297.0 | 51.0 | 42.7 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 318.9 | 59.3 | 49.3 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 273.3 | 46.6 | 39.2 | なし |
| int-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 863.6 | 219.1 | 127.2 | 556.7 / 263.7 / 189.1 |
| fork-symbol-all | 派生版: ./symbol の全exportを保持 | 248.1 | 38.3 | 30.5 | なし |
| fork-core | 派生版: PublicKey と utils のみ | 2.5 | 1.2 | 1.1 | なし |
| fork-facade | 派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出） | 235.1 | 35.4 | 28.1 | なし |
| fork-facade-sign | 派生版: SymbolFacade（上記と秘密鍵での署名） | 235.0 | 35.6 | 28.1 | なし |
| fork-models | 派生版: models のみ | 188.3 | 17.7 | 13.6 | なし |
| fork-tx | 派生版: SymbolTransactionFactory | 207.1 | 25.0 | 19.8 | なし |
| fork-address-id | 派生版: アドレスとID生成 | 184.0 | 21.0 | 16.5 | なし |
| fork-message | 派生版: KeyPair と MessageEncoder（Web Crypto） | 33.1 | 12.9 | 10.6 | なし |
| fork-wallet | 派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 235.5 | 35.8 | 28.2 | なし |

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
| pub-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 1598.5 | 446.9 | 291.5 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 168.5 | 14.5 | 11.3 | なし |
| int-tx | TransactionFactory | 292.4 | 48.3 | 40.3 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 293.0 | 48.4 | 40.4 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 314.6 | 56.6 | 46.9 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 269.3 | 43.8 | 37.0 | なし |
| int-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 847.7 | 208.4 | 115.3 | 556.7 / 263.7 / 189.1 |
| fork-symbol-all | 派生版: ./symbol の全exportを保持 | 246.7 | 37.4 | 29.8 | なし |
| fork-core | 派生版: PublicKey と utils のみ | 2.3 | 1.1 | 1.0 | なし |
| fork-facade | 派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出） | 233.7 | 34.6 | 27.5 | なし |
| fork-facade-sign | 派生版: SymbolFacade（上記と秘密鍵での署名） | 233.8 | 34.8 | 27.4 | なし |
| fork-models | 派生版: models のみ | 193.6 | 24.6 | 19.3 | なし |
| fork-tx | 派生版: SymbolTransactionFactory | 217.6 | 29.4 | 23.0 | なし |
| fork-address-id | 派生版: アドレスとID生成 | 194.6 | 25.2 | 19.7 | なし |
| fork-message | 派生版: KeyPair と MessageEncoder（Web Crypto） | 206.2 | 28.8 | 22.9 | なし |
| fork-wallet | 派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 234.3 | 34.9 | 27.6 | なし |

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
| pub-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 850.7 | 209.3 | 116.3 | 556.7 / 263.7 / 189.1 |
| int-models | symbol/models.js のみ | 168.5 | 14.5 | 11.3 | なし |
| int-tx | TransactionFactory | 292.4 | 48.3 | 40.3 | なし |
| int-tx-hash | TransactionFactory、merkle、SHA3-256 | 293.0 | 48.4 | 40.4 | なし |
| int-tx-hash-verify | 上記と署名検証（Verifier） | 314.6 | 56.6 | 46.9 | 556.7 / 263.7 / 189.1 |
| int-address-id | アドレスとID生成 | 269.3 | 43.8 | 37.0 | なし |
| int-wallet | 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 847.7 | 208.4 | 115.3 | 556.7 / 263.7 / 189.1 |
| fork-symbol-all | 派生版: ./symbol の全exportを保持 | 246.7 | 37.4 | 29.8 | なし |
| fork-core | 派生版: PublicKey と utils のみ | 2.3 | 1.1 | 1.0 | なし |
| fork-facade | 派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出） | 233.7 | 34.6 | 27.5 | なし |
| fork-facade-sign | 派生版: SymbolFacade（上記と秘密鍵での署名） | 233.8 | 34.8 | 27.4 | なし |
| fork-models | 派生版: models のみ | 168.5 | 14.5 | 11.3 | なし |
| fork-tx | 派生版: SymbolTransactionFactory | 205.9 | 24.6 | 19.5 | なし |
| fork-address-id | 派生版: アドレスとID生成 | 182.7 | 20.4 | 16.1 | なし |
| fork-message | 派生版: KeyPair と MessageEncoder（Web Crypto） | 32.7 | 12.4 | 10.4 | なし |
| fork-wallet | 派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化） | 234.3 | 34.9 | 27.6 | なし |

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

| シナリオ | @noble/hashes | RIPEMD-160、Buffer、streamなどの互換コード | SDK: NEMモデル（自動生成） | SDK: Symbolモデル（自動生成） | SDK: その他 | SDK: 署名・鍵・暗号化 | SDK: 記述子（自動生成） | WASMの接続コード | crypto-browserify・bn.js・ellipticなど | エントリーとバンドラーのコード | ニーモニック（bitcore-mnemonic、@scure/bip39）とその依存 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pub-all | 16.7 | 122.0 | 66.5 | 179.3 | 27.5 | 17.6 | 10.0 | 3.1 | 514.9 | 35.8 | 696.6 |
| pub-symbol-all | 16.6 | 122.0 | 0.0 | 179.1 | 22.2 | 14.5 | 6.5 | 3.1 | 514.8 | 30.8 | 696.6 |
| pub-core | 0.0 | 122.1 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 514.6 | 18.0 | 696.7 |
| pub-facade | 16.6 | 122.0 | 0.0 | 179.1 | 18.2 | 13.8 | 0.0 | 3.1 | 514.8 | 32.2 | 696.6 |
| pub-facade-sign | 16.6 | 122.0 | 0.0 | 179.1 | 18.2 | 13.8 | 0.0 | 3.1 | 514.8 | 32.2 | 696.6 |
| pub-models | 16.6 | 122.0 | 0.0 | 164.0 | 9.2 | 10.1 | 0.0 | 2.6 | 514.8 | 23.8 | 696.6 |
| pub-tx | 16.6 | 122.0 | 0.0 | 178.7 | 14.6 | 10.1 | 0.0 | 2.6 | 514.8 | 31.5 | 696.6 |
| pub-address-id | 16.6 | 122.0 | 0.0 | 164.0 | 10.1 | 10.1 | 0.0 | 2.6 | 514.8 | 23.7 | 696.6 |
| pub-message | 16.6 | 122.0 | 0.0 | 164.3 | 9.4 | 13.6 | 0.0 | 3.1 | 514.8 | 24.1 | 696.6 |
| pub-wallet | 16.6 | 122.0 | 0.0 | 179.1 | 18.2 | 13.8 | 0.0 | 3.1 | 514.8 | 32.8 | 696.6 |
| int-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 | 0.0 |
| int-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 8.4 | 0.0 |
| int-tx-hash | 5.8 | 85.8 | 0.0 | 177.4 | 14.7 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 | 0.0 |
| int-tx-hash-verify | 12.0 | 85.6 | 0.0 | 178.5 | 14.8 | 10.2 | 0.0 | 3.1 | 0.0 | 14.9 | 0.0 |
| int-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 2.0 | 0.0 |
| int-wallet | 16.6 | 121.5 | 0.0 | 178.6 | 15.1 | 13.7 | 0.0 | 3.1 | 471.8 | 29.8 | 0.0 |
| fork-symbol-all | 19.0 | 0.0 | 0.0 | 177.4 | 21.9 | 14.5 | 6.5 | 0.0 | 0.0 | 10.1 | 0.0 |
| fork-core | 0.0 | 0.0 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 | 0.0 |
| fork-facade | 19.0 | 0.0 | 0.0 | 177.4 | 18.2 | 13.8 | 0.0 | 0.0 | 0.0 | 6.8 | 0.0 |
| fork-facade-sign | 18.9 | 0.0 | 0.0 | 177.5 | 18.2 | 13.9 | 0.0 | 0.0 | 0.0 | 6.7 | 0.0 |
| fork-models | 13.9 | 0.0 | 0.0 | 162.8 | 9.2 | 9.6 | 0.0 | 0.0 | 0.0 | 0.6 | 0.0 |
| fork-tx | 14.0 | 0.0 | 0.0 | 177.4 | 14.6 | 9.6 | 0.0 | 0.0 | 0.0 | 6.7 | 0.0 |
| fork-address-id | 14.0 | 0.0 | 0.0 | 163.0 | 10.1 | 9.7 | 0.0 | 0.0 | 0.0 | 0.3 | 0.0 |
| fork-message | 18.9 | 0.0 | 0.0 | 163.0 | 9.4 | 13.7 | 0.0 | 0.0 | 0.0 | 0.4 | 0.0 |
| fork-wallet | 18.9 | 0.0 | 0.0 | 177.5 | 18.2 | 13.9 | 0.0 | 0.0 | 0.0 | 7.2 | 0.0 |

## 内訳: webpack / assume-pure（圧縮前）

| シナリオ | @noble/hashes | RIPEMD-160、Buffer、streamなどの互換コード | SDK: NEMモデル（自動生成） | SDK: Symbolモデル（自動生成） | SDK: その他 | SDK: 署名・鍵・暗号化 | SDK: 記述子（自動生成） | WASMの接続コード | crypto-browserify・bn.js・ellipticなど | エントリーとバンドラーのコード | ニーモニック（bitcore-mnemonic、@scure/bip39）とその依存 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pub-all | 16.7 | 122.0 | 66.5 | 179.3 | 27.5 | 17.6 | 10.0 | 3.1 | 514.9 | 36.6 | 696.6 |
| pub-symbol-all | 16.6 | 121.5 | 0.0 | 178.6 | 22.2 | 14.4 | 6.5 | 3.1 | 472.0 | 29.1 | 0.0 |
| pub-core | 0.0 | 0.0 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 | 0.0 |
| pub-facade | 16.6 | 121.5 | 0.0 | 178.6 | 18.2 | 13.7 | 0.0 | 3.1 | 471.8 | 29.8 | 0.0 |
| pub-facade-sign | 16.6 | 121.5 | 0.0 | 178.6 | 18.2 | 13.7 | 0.0 | 3.1 | 471.8 | 29.8 | 0.0 |
| pub-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 | 0.0 |
| pub-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 8.4 | 0.0 |
| pub-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 2.0 | 0.0 |
| pub-message | 16.6 | 121.4 | 0.0 | 0.0 | 1.9 | 13.5 | 0.0 | 3.1 | 471.9 | 20.7 | 0.0 |
| pub-wallet | 16.6 | 121.5 | 0.0 | 178.6 | 18.2 | 13.7 | 0.0 | 3.1 | 471.8 | 30.3 | 0.0 |
| int-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 | 0.0 |
| int-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 8.4 | 0.0 |
| int-tx-hash | 5.8 | 85.8 | 0.0 | 177.4 | 14.7 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 | 0.0 |
| int-tx-hash-verify | 12.0 | 85.6 | 0.0 | 178.5 | 14.8 | 10.2 | 0.0 | 3.1 | 0.0 | 15.2 | 0.0 |
| int-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 2.0 | 0.0 |
| int-wallet | 16.6 | 121.5 | 0.0 | 178.6 | 15.1 | 13.7 | 0.0 | 3.1 | 471.8 | 30.0 | 0.0 |
| fork-symbol-all | 19.0 | 0.0 | 0.0 | 177.4 | 21.9 | 14.5 | 6.5 | 0.0 | 0.0 | 10.1 | 0.0 |
| fork-core | 0.0 | 0.0 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 | 0.0 |
| fork-facade | 18.9 | 0.0 | 0.0 | 177.5 | 18.2 | 13.9 | 0.0 | 0.0 | 0.0 | 6.8 | 0.0 |
| fork-facade-sign | 18.9 | 0.0 | 0.0 | 177.5 | 18.2 | 13.9 | 0.0 | 0.0 | 0.0 | 6.7 | 0.0 |
| fork-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 | 0.0 |
| fork-tx | 9.3 | 0.0 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 6.7 | 0.0 |
| fork-address-id | 9.3 | 0.0 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.3 | 0.0 |
| fork-message | 16.9 | 0.0 | 0.0 | 0.0 | 1.8 | 13.4 | 0.0 | 0.0 | 0.0 | 0.4 | 0.0 |
| fork-wallet | 18.9 | 0.0 | 0.0 | 177.5 | 18.2 | 13.9 | 0.0 | 0.0 | 0.0 | 7.2 | 0.0 |

## 内訳: webpack / no-crypto（圧縮前）

| シナリオ | @noble/hashes | RIPEMD-160、Buffer、streamなどの互換コード | SDK: NEMモデル（自動生成） | SDK: Symbolモデル（自動生成） | SDK: その他 | SDK: 署名・鍵・暗号化 | SDK: 記述子（自動生成） | WASMの接続コード | crypto-browserify・bn.js・ellipticなど | エントリーとバンドラーのコード | ニーモニック（bitcore-mnemonic、@scure/bip39）とその依存 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pub-core | 0.0 | 0.0 | 0.0 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.2 | 0.0 |
| pub-facade | 16.6 | 85.6 | 0.0 | 178.5 | 18.2 | 13.6 | 0.0 | 3.1 | 0.0 | 16.0 | 0.0 |
| pub-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 | 0.0 |
| pub-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 | 0.0 |
| pub-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 2.1 | 0.0 |
| int-models | 0.0 | 0.0 | 0.0 | 162.7 | 4.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.5 | 0.0 |
| int-tx | 5.8 | 85.8 | 0.0 | 177.3 | 14.3 | 0.0 | 0.0 | 0.0 | 0.0 | 8.5 | 0.0 |
| int-tx-hash | 5.8 | 85.8 | 0.0 | 177.4 | 14.7 | 0.0 | 0.0 | 0.0 | 0.0 | 8.6 | 0.0 |
| int-tx-hash-verify | 12.0 | 85.6 | 0.0 | 178.5 | 14.8 | 10.2 | 0.0 | 3.1 | 0.0 | 15.2 | 0.0 |
| int-address-id | 5.8 | 85.7 | 0.0 | 162.8 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 | 2.1 | 0.0 |
