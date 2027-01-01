// ソースマップの元ファイル名を、集計用のグループに分類する
const sdkGroups = [
	['SDK: Symbolモデル（自動生成）', /^symbol\/models\.js$/],
	['SDK: NEMモデル（自動生成）', /^nem\/models\.js$/],
	['SDK: 記述子（自動生成）', /^(symbol|nem)\/models_ts\.js$/],
	['SDK: 署名・鍵・暗号化', /^(impl\/|SharedKey|Cipher|Bip32|(symbol|nem)\/(KeyPair|SharedKey|MessageEncoder|VotingKeysGenerator))/],
	['SDK: その他', /./]
];

export const packageOf = source => {
	const index = source.lastIndexOf('node_modules/');
	if (-1 === index)
		return undefined;

	const parts = source.slice(index + 'node_modules/'.length).split('/');
	return parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
};

const walletPackages = ['@scure/bip39', '@scure/base', 'bitcore-mnemonic', 'bitcore-lib', 'lodash', 'unorm', 'bech32', 'bs58', 'base-x', 'buffer-compare', 'url', 'assert', 'punycode',
	'qs', 'util', 'object-is', 'object.assign', 'is-nan', 'side-channel', 'side-channel-list', 'side-channel-map', 'side-channel-weakmap',
	'object-inspect', 'object-keys', 'define-properties', 'is-regex', 'safe-regex-test', 'is-arguments', 'is-generator-function'];
const commonPackages = ['buffer', 'base64-js', 'ieee754', 'process', 'ripemd160', 'hash-base', 'readable-stream', 'stream-browserify', 'inherits',
	'safe-buffer', 'core-util-is', 'isarray', 'process-nextick-args', 'string_decoder', 'util-deprecate', 'events', 'path-browserify',
	// hash-baseとto-bufferを経由してripemd160から読み込まれる
	'to-buffer', 'typed-array-buffer', 'is-typed-array', 'which-typed-array', 'available-typed-arrays', 'possible-typed-array-names',
	'get-intrinsic', 'get-proto', 'dunder-proto', 'call-bind', 'call-bind-apply-helpers', 'call-bound', 'define-data-property', 'es-define-property',
	'es-errors', 'es-object-atoms', 'for-each', 'is-callable', 'function-bind', 'gopd', 'has-property-descriptors', 'has-symbols', 'has-tostringtag',
	'hasown', 'math-intrinsics', 'set-function-length', 'async-function', 'async-generator-function', 'generator-function'];

export const classify = source => {
	const packageName = packageOf(source);
	if (['symbol-sdk', '@nemnesia/symbol-sdk'].includes(packageName)) {
		const file = source.slice(source.lastIndexOf('symbol-sdk/src/') + 'symbol-sdk/src/'.length);
		return sdkGroups.find(([, pattern]) => pattern.test(file))[0];
	}
	if ('@noble/hashes' === packageName)
		return '@noble/hashes';
	if (packageName?.startsWith('symbol-crypto-wasm'))
		return 'WASMの接続コード';
	if (walletPackages.includes(packageName))
		return 'ニーモニック（bitcore-mnemonic、@scure/bip39）とその依存';
	if (commonPackages.includes(packageName))
		return 'RIPEMD-160、Buffer、streamなどの互換コード';
	return packageName ? 'crypto-browserify・bn.js・ellipticなど' : 'エントリーとバンドラーのコード';
};
