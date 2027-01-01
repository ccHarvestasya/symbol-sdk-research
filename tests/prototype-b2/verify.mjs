// B2案の試作を公式SDKと比べる。使い方は README.md を参照
// SYMBOL_REPO=<公式リポジトリ> ADAPTER_REPO=<kusabit-sss-adapter> node verify.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = import.meta.dirname;
const { SYMBOL_REPO, ADAPTER_REPO } = process.env;

// 期待値を作る公式SDKは、試作とは別にインストールしたものを使う
const resolveOfficial = createRequire(path.join(root, '../../benchmarks/bundle-size/package.json')).resolve;
const importOfficial = name => import(pathToFileURL(resolveOfficial(name)));
const { Hash256, PrivateKey, PublicKey, Signature } = await importOfficial('symbol-sdk');
const { KeyPair, SymbolFacade, SymbolTransactionFactory, Verifier, models } = await importOfficial('symbol-sdk/symbol');

// ソースと、最適化後のバンドルの両方を調べる。sideEffectsの設定で必要な処理が消えていないかを確かめるため
delete globalThis._bitcore; // 公式の依存bitcore-libは、2つ目の読み込みを例外にするため、印を消す
const source = await import('../../prototypes/b2/src/index.js');
await import('../../prototypes/b2/dist/pure/full/bundle.js');
const builds = { ソース: source, 'バンドル（pure）': globalThis.__sdk };

const toHex = bytes => Buffer.from(bytes).toString('hex').toUpperCase();
const toBytes = hex => Uint8Array.from(Buffer.from(hex, 'hex'));
const facade = new SymbolFacade('testnet');
const generationHash = facade.network.generationHashSeed.bytes;
// 公式READMEに掲載されているテスト用の秘密鍵と、単純なテスト用の値。実際の資産には使わない
const keyPair = new KeyPair(new PrivateKey('EDB671EB741BD676969D8A035271D1EE5E75DF33278083D877F23615EB839FEC'));
const cosigner = new KeyPair(new PrivateKey('00'.repeat(31) + '01'));

const results = {};
const check = (group, isPassed, detail) => {
	results[group] ??= { 件数: 0, 不一致: 0 };
	++results[group].件数;
	if (!isPassed) {
		++results[group].不一致;
		if (3 >= results[group].不一致)
			console.log(`不一致: ${group}: ${detail}`);
	}
};
const attempt = task => {
	try {
		return task();
	} catch {
		return '例外';
	}
};
// 再現できる乱数（線形合同法）
let seed = 20270101;
const random = limit => {
	seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
	return (seed >>> 8) % limit;
};
const sign = payload => {
	const transaction = SymbolTransactionFactory.deserialize(payload);
	transaction.signerPublicKey.bytes = keyPair.publicKey.bytes;
	SymbolTransactionFactory.attachSignature(transaction, facade.signTransaction(keyPair, transaction));
	return transaction.serialize();
};

const vectors = JSON.parse(fs.readFileSync(path.join(SYMBOL_REPO, 'tests/vectors/symbol/models/transactions.json')));
const payloads = vectors.map(({ payload }) => toBytes(payload));
const information = {
	'ベクターにある種別の数': new Set(vectors.map(vector => vector.schema_name)).size,
	'公式SDKにある種別のうち、ベクターにないもの': Object.keys(models)
		.filter(name => /Transaction(V\d+)$/.test(name) && !/^(Embedded|NonVerifiable)/.test(name) && !vectors.some(vector => name === vector.schema_name))
};
const fuzz = { 入力: 0, 公式が例外: 0, 公式で元のバイト列に戻らない: 0, 比較できた: 0 };

for (const [name, sdk] of Object.entries(builds)) {
	const group = label => `${name}: ${label}`;
	for (const [index, payload] of payloads.entries()) {
		const label = vectors[index].test_name;
		check(group('公式ベクターの往復'), toHex(sdk.SymbolTransactionFactory.deserialize(payload).serialize()) === toHex(payload), label);
		for (const [kind, target] of [['そのまま', payload], ['署名後', sign(payload)]]) {
			const transaction = SymbolTransactionFactory.deserialize(target);
			check(group(`公式ベクターのハッシュ（${kind}）`), toHex(sdk.hashTransaction(generationHash, target)) === facade.hashTransaction(transaction).toString(), label);
			check(group(`公式ベクターの署名対象（${kind}）`), toHex(sdk.extractSigningPayload(generationHash, target)) === toHex(facade.extractSigningPayload(transaction)), label);
		}
		const signed = sign(payload);
		const { signature } = SymbolTransactionFactory.deserialize(signed);
		const verify = message => sdk.verifySignature(keyPair.publicKey.bytes, message, signature.bytes);
		const signingPayload = sdk.extractSigningPayload(generationHash, signed);
		check(group('署名の検証'), true === await verify(signingPayload), label);
		signingPayload[random(signingPayload.length)] ^= 1;
		check(group('改変した署名対象の検証'), false === await verify(signingPayload), label);

		const hash = sdk.hashTransaction(generationHash, signed);
		const cosignature = SymbolFacade.cosignTransactionHash(cosigner, new Hash256(hash), true);
		check(group('連署の検証'), true === await sdk.verifySignature(cosignature.signerPublicKey.bytes, hash, cosignature.signature.bytes), label);

		// 別のバッファの途中を指すUint8Array
		const shifted = new Uint8Array(payload.length + 7);
		shifted.set(payload, 5);
		check(group('途中から始まるバイト列'), toHex(sdk.hashTransaction(generationHash, shifted.subarray(5, 5 + payload.length))) === toHex(sdk.hashTransaction(generationHash, payload)), label);

		for (const [kind, broken] of Object.entries({
			末尾の欠落: payload.subarray(0, -1), 余分な末尾: Uint8Array.from([...payload, 0]), 空: new Uint8Array(),
			ヘッダーのみ: payload.subarray(0, 127), Hex文字列: toHex(payload), 通常の配列: [...payload]
		})) {
			check(group(`不正な入力の拒否（${kind}）`), '例外' === attempt(() => sdk.hashTransaction(generationHash, broken))
				&& '例外' === attempt(() => sdk.extractSigningPayload(generationHash, broken)), label);
		}
		check(group('不正なgenerationHashの拒否'), '例外' === attempt(() => sdk.hashTransaction(generationHash.subarray(1), payload)), label);

		// 1バイトを変えたペイロードでも、公式が読めて元に戻せるものは、同じ結果になるか
		for (let i = 0; 50 > i; ++i) {
			const changed = Uint8Array.from(payload);
			changed[4 + random(payload.length - 4)] ^= 1 + random(255);
			++fuzz.入力;
			const transaction = attempt(() => SymbolTransactionFactory.deserialize(changed));
			if ('例外' === transaction || '例外' === attempt(() => transaction.serialize())) {
				++fuzz.公式が例外;
			} else if (toHex(transaction.serialize()) !== toHex(changed)) {
				++fuzz.公式で元のバイト列に戻らない;
			} else {
				++fuzz.比較できた;
				check(group('1バイトを変えた入力のハッシュ'), toHex(sdk.hashTransaction(generationHash, changed)) === facade.hashTransaction(transaction).toString(), label);
				check(group('1バイトを変えた入力の署名対象'), toHex(sdk.extractSigningPayload(generationHash, changed)) === toHex(facade.extractSigningPayload(transaction)), label);
			}
		}
	}

	// 内部トランザクションのハッシュと、アグリゲートの作成
	const descriptor = i => ({
		type: 'transfer_transaction_v1', signerPublicKey: keyPair.publicKey.toString(),
		recipientAddress: facade.network.publicKeyToAddress(cosigner.publicKey).toString(),
		mosaics: [{ mosaicId: 0x7CDF3B117A3C40CCn, amount: BigInt(i + 1) }], message: new Uint8Array(i % 9)
	});
	const network = sdk.Network.NETWORKS.find(candidate => 'testnet' === candidate.name);
	const create = (factory, hashEmbedded, count) => {
		const transactions = Array.from({ length: count }, (_, i) => factory.createEmbedded(descriptor(i)));
		const transactionsHash = hashEmbedded(transactions);
		return toHex(factory.create({
			type: 'aggregate_complete_transaction_v3', signerPublicKey: keyPair.publicKey.toString(), fee: 1n, deadline: 2n, transactionsHash, transactions
		}).serialize());
	};
	for (let count = 0; 100 >= count; ++count) {
		const actual = create(new sdk.SymbolTransactionFactory(network), list => sdk.hashEmbeddedTransactions(list.map(item => item.serialize())), count);
		const expected = create(facade.transactionFactory, list => SymbolFacade.hashEmbeddedTransactions(list), count);
		check(group('アグリゲートの作成とtransactionsHash（0〜100件）'), actual === expected, `${count}件`);
	}
	const amount = 2n ** 64n - 1n;
	const large = factory => toHex(factory.create({ ...descriptor(0), fee: amount, deadline: amount, mosaics: [{ mosaicId: amount, amount }] }).serialize());
	check(group('64ビットの最大値'), large(new sdk.SymbolTransactionFactory(network)) === large(facade.transactionFactory), '');
	check(group('64ビットを超える値の拒否'), '例外' === attempt(() => new sdk.SymbolTransactionFactory(network).create({ ...descriptor(0), fee: amount + 1n }).serialize()), '');

	// アドレス、時刻、ID
	const { generateMosaicId } = await importOfficial('symbol-sdk/symbol');
	for (let i = 0; 100 > i; ++i) {
		const publicKey = new KeyPair(new PrivateKey(Uint8Array.from({ length: 32 }, () => random(256)))).publicKey;
		const expected = facade.network.publicKeyToAddress(publicKey);
		const actual = network.publicKeyToAddress(new sdk.PublicKey(publicKey.bytes));
		check(group('公開鍵からアドレスへの変換'), actual.toString() === expected.toString() && network.isValidAddressString(expected.toString()), '');
		check(group('モザイクIDの生成'), sdk.generateMosaicId(actual, i) === generateMosaicId(expected, i), '');
	}
}
const signVectors = JSON.parse(fs.readFileSync(path.join(SYMBOL_REPO, 'tests/vectors/symbol/crypto/2.test-sign.json'))).slice(0, 500);
for (const { publicKey, data, signature } of signVectors) {
	const expected = new Verifier(new PublicKey(publicKey)).verify(toBytes(data), new Signature(signature));
	check('ソース: 公式の署名ベクター500件（Node.js）', expected === await source.verifySignature(toBytes(publicKey), toBytes(data), toBytes(signature)), publicKey);
}

// 署名器の代わり。実際のウォレットと同じく、署名者の公開鍵を自分のものにして署名する。公式SDKを使う
const adapterResults = {};
if (ADAPTER_REPO) {
	globalThis.window = globalThis; // 署名器の公式クライアントはwindowを読む
	const adapter = await import(pathToFileURL(path.join(ADAPTER_REPO, 'src/index.ts')));
	const wallet = { name: 'test', address: facade.network.publicKeyToAddress(keyPair.publicKey).toString(), publicKey: keyPair.publicKey.toString(), networkType: 152 };
	let respond;
	let pending;
	globalThis.catapult = {
		isKusabistWallet: true,
		getActiveAccount: () => ({ ...wallet }),
		requestPermissions: async () => {},
		requestSignTransaction: async payload => respond(payload)
	};
	globalThis.SSS = {
		activeName: wallet.name, activeAddress: wallet.address, activePublicKey: wallet.publicKey, activeNetworkType: wallet.networkType,
		setTransactionByPayload: payload => { pending = payload; },
		requestSign: async () => ({ payload: respond(pending) })
	};
	const honest = payload => toHex(sign(toBytes(payload)));
	const changeByte = (offset, resign) => payload => {
		const bytes = toBytes(payload);
		bytes[offset] ^= 1;
		return resign ? honest(toHex(bytes)) : toHex(bytes);
	};
	const sdk = builds['バンドル（pure）'];
	const network = sdk.Network.NETWORKS.find(candidate => 'testnet' === candidate.name);
	const factory = new sdk.SymbolTransactionFactory(network);
	const transfer = { type: 'transfer_transaction_v1', recipientAddress: wallet.address, mosaics: [{ mosaicId: 0x7CDF3B117A3C40CCn, amount: 1n }] };
	const embedded = [factory.createEmbedded({ ...transfer, signerPublicKey: wallet.publicKey })];
	const targets = {
		送金: factory.create({ ...transfer, signerPublicKey: wallet.publicKey, fee: 1000n, deadline: 7200000n }),
		アグリゲート: factory.create({
			type: 'aggregate_bonded_transaction_v3', signerPublicKey: wallet.publicKey, fee: 1000n, deadline: 7200000n,
			transactionsHash: sdk.hashEmbeddedTransactions(embedded.map(item => item.serialize())), transactions: embedded
		})
	};
	const signers = await adapter.detectWallets();
	check('アダプタが模擬の署名器を2つ検出', 'kusabit,sss' === signers.map(({ type }) => type).join(), '');
	for (const signer of signers) {
		for (const [name, transaction] of Object.entries(targets)) {
			const unsigned = transaction.serialize();
			const key = `${signer.type}、${name}`;
			respond = honest;
			const { payload, signerPublicKey } = await signer.signTransaction(toHex(unsigned));
			const signed = toBytes(payload);
			const official = SymbolTransactionFactory.deserialize(signed);
			const isVerified = await sdk.verifySignature(toBytes(signerPublicKey), sdk.extractSigningPayload(generationHash, signed), signed.subarray(8, 72));
			adapterResults[key] = {
				ハッシュが公式と一致: toHex(sdk.hashTransaction(generationHash, signed)) === facade.hashTransaction(official).toString(),
				署名を検証できる: isVerified
			};
			// 試作が作った未署名ペイロードを、署名器が書き換えた場合。署名し直しても検出できるか
			const errors = {};
			for (const [kind, response] of Object.entries({
				'期限を変えて署名': changeByte(120, true), '手数料を変えて署名': changeByte(112, true), '末尾のバイトを変えて返す': changeByte(unsigned.length - 1, false),
				'未署名のまま返す': payload_ => payload_
			})) {
				respond = response;
				errors[kind] = await signer.signTransaction(toHex(unsigned)).then(() => '受け入れた', error => error.code ?? String(error));
			}
			// 署名だけが不正な場合は、アダプタは検証しないため、試作の署名検証で見つける
			respond = payload_ => { const bytes = toBytes(honest(payload_)); bytes[8] ^= 1; return toHex(bytes); };
			const forged = toBytes((await signer.signTransaction(toHex(unsigned))).payload);
			adapterResults[key].アダプタの判定 = errors;
			adapterResults[key].署名が不正な場合 = {
				アダプタ: '受け入れた',
				試作の署名検証: await sdk.verifySignature(toBytes(signerPublicKey), sdk.extractSigningPayload(generationHash, forged), forged.subarray(8, 72))
			};
			const isPassed = adapterResults[key].ハッシュが公式と一致 && isVerified && Object.values(errors).every(code => 'RESULT_MISMATCH' === code)
				&& false === adapterResults[key].署名が不正な場合.試作の署名検証;
			check('アダプタとの連携（模擬の署名器）', isPassed, `${key} ${JSON.stringify(adapterResults[key])}`);
		}
	}
}

const mismatches = Object.values(results).reduce((sum, { 不一致 }) => sum + 不一致, 0);
fs.mkdirSync(path.join(root, 'results'), { recursive: true });
fs.writeFileSync(path.join(root, 'results/node.json'), `${JSON.stringify({ 情報: information, 検証: results, 変えた入力の内訳: fuzz, アダプタ: adapterResults }, undefined, '\t')}\n`);
console.log(JSON.stringify(information), JSON.stringify(fuzz));
console.table(results);
console.log(ADAPTER_REPO ? '' : 'ADAPTER_REPOの指定がないため、アダプタとの連携は未実行', `不一致 ${mismatches}件`);
process.exitCode = mismatches ? 1 : 0;
