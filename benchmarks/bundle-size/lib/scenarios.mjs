// 計測シナリオの定義。
// kind: public = package.jsonのexportsで公開された経路 / internal = 公開されていない内部ファイルを直接読む経路
//       fork = 派生版 @nemnesia/symbol-sdk の公開経路。対応するpub-と同じ処理を行う
// 内部経路は「必要なモジュールを抽出できた場合」の見積もり用で、利用者が使える構成ではない。
export const scenarios = [
	{ id: 'baseline', kind: 'none', label: 'SDK未使用' },
	{ id: 'pub-all', kind: 'public', label: '3つの公開エントリーポイントをすべて保持' },
	{ id: 'pub-symbol-all', kind: 'public', label: 'symbol-sdk/symbol の全exportを保持' },
	{ id: 'pub-core', kind: 'public', label: 'symbol-sdk の PublicKey と utils のみ' },
	{ id: 'pub-facade', kind: 'public', label: 'SymbolFacade（作成・ハッシュ・署名対象の抽出）' },
	{ id: 'pub-facade-sign', kind: 'public', label: 'SymbolFacade（上記と秘密鍵での署名）' },
	{ id: 'pub-models', kind: 'public', label: 'models のみ（転送の組み立てとシリアライズ）' },
	{ id: 'pub-tx', kind: 'public', label: 'SymbolTransactionFactory（作成・シリアライズ・復元）' },
	{ id: 'pub-address-id', kind: 'public', label: 'アドレスとID生成' },
	{ id: 'pub-message', kind: 'public', label: 'KeyPair と MessageEncoder' },
	{ id: 'pub-wallet', kind: 'public', label: '暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化）' },
	{ id: 'int-models', kind: 'internal', label: 'symbol/models.js のみ' },
	{ id: 'int-tx', kind: 'internal', label: 'TransactionFactory' },
	{ id: 'int-tx-hash', kind: 'internal', label: 'TransactionFactory、merkle、SHA3-256' },
	{ id: 'int-tx-hash-verify', kind: 'internal', label: '上記と署名検証（Verifier）' },
	{ id: 'int-address-id', kind: 'internal', label: 'アドレスとID生成' },
	{ id: 'int-wallet', kind: 'internal', label: '暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化）' },
	{ id: 'fork-symbol-all', kind: 'fork', label: '派生版: ./symbol の全exportを保持' },
	{ id: 'fork-core', kind: 'fork', label: '派生版: PublicKey と utils のみ' },
	{ id: 'fork-facade', kind: 'fork', label: '派生版: SymbolFacade（作成・ハッシュ・署名対象の抽出）' },
	{ id: 'fork-facade-sign', kind: 'fork', label: '派生版: SymbolFacade（上記と秘密鍵での署名）' },
	{ id: 'fork-models', kind: 'fork', label: '派生版: models のみ' },
	{ id: 'fork-tx', kind: 'fork', label: '派生版: SymbolTransactionFactory' },
	{ id: 'fork-address-id', kind: 'fork', label: '派生版: アドレスとID生成' },
	{ id: 'fork-message', kind: 'fork', label: '派生版: KeyPair と MessageEncoder（Web Crypto）' },
	{ id: 'fork-wallet', kind: 'fork', label: '派生版: 暗号化もSDKに含めた機能一式（作成、ハッシュ、署名検証、暗号化）' }
];

// variant:
//   published   配布されたままのパッケージ
//   assume-pure SDKのsrcに副作用がないとバンドラーへ伝えた場合（仮定）
//   no-crypto   assume-pureに加え、Nodeのcryptoを空のモジュールに置き換えた場合（仮定）
export const variants = ['published', 'assume-pure', 'no-crypto'];

export const bundlers = ['webpack', 'esbuild', 'rolldown'];

// no-cryptoは秘密鍵や暗号化を使わないシナリオだけで意味がある
export const isApplicable = (scenario, variant) =>
	'no-crypto' !== variant || ['pub-facade', 'pub-models', 'pub-tx', 'pub-address-id', 'pub-core', 'int-models', 'int-tx', 'int-tx-hash', 'int-tx-hash-verify', 'int-address-id']
		.includes(scenario.id);
