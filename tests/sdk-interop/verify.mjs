// 公式v3、派生版、v2のSDKを、同じ入力で比べる。署名器の実機は使わない。
// 使い方: SYMBOL_REPO=<公式リポジトリのチェックアウト> node verify.mjs
// 鍵はすべて公開されたテスト用の値で、ネットワークには接続しない。
import * as official from 'symbol-sdk';
import * as officialSymbol from 'symbol-sdk/symbol';
import * as fork from '@nemnesia/symbol-sdk';
import * as forkSymbol from '@nemnesia/symbol-sdk/symbol';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const v2Versions = { '2.0.4': require('symbol-sdk-v2-204'), '2.0.7': require('symbol-sdk-v2-207') };
const vectorsRoot = path.join(process.env.SYMBOL_REPO ?? '', 'tests/vectors/symbol');
const loadVectors = name => JSON.parse(fs.readFileSync(path.join(vectorsRoot, name), 'utf8'));

// 公式のテストベクターと同じ形式の、検証専用の鍵
const KEY_A = 'EDB671EB741BD676969D8A035271D1EE5E75DF33278083D877F23615EB839FEC';
const KEY_B = '0000000000000000000000000000000000000000000000000000000000000001';
const TESTNET = 152;

const { utils } = official;
const toHex = bytes => utils.uint8ToHex(bytes);
const toBytes = hex => utils.hexToUint8(hex);
const facade = new officialSymbol.SymbolFacade('testnet');
const forkFacade = new forkSymbol.SymbolFacade('testnet');
const seed = facade.network.generationHashSeed.toString();
const accountA = facade.createAccount(new official.PrivateKey(KEY_A));
const accountB = facade.createAccount(new official.PrivateKey(KEY_B));

const results = {};
const attempt = action => {
	try {
		return action();
	} catch (error) {
		return `例外: ${String(error?.message ?? error).split('\n')[0].slice(0, 120)}`;
	}
};
const attemptAsync = async action => {
	try {
		return await action();
	} catch (error) {
		return `例外: ${error?.name}: ${String(error?.message ?? error).slice(0, 120)}`;
	}
};
const deserialize = payload => officialSymbol.SymbolTransactionFactory.deserialize(toBytes(payload));

// region 派生版と公式

const compareAll = (vectors, compute) => {
	const mismatches = vectors.filter(vector => !compute(vector));
	return { 件数: vectors.length, 一致: vectors.length - mismatches.length, 不一致の例: mismatches.slice(0, 3).map(vector => vector.test_name ?? JSON.stringify(vector).slice(0, 100)) };
};
const transactions = loadVectors('models/transactions.json');

results['派生版: モデルの往復とハッシュ'] = compareAll(transactions, ({ payload }) => {
	const expected = deserialize(payload);
	const actual = forkSymbol.SymbolTransactionFactory.deserialize(toBytes(payload));
	return payload === toHex(actual.serialize())
		&& facade.hashTransaction(expected).toString() === forkFacade.hashTransaction(actual).toString()
		&& toHex(facade.extractSigningPayload(expected)) === toHex(forkFacade.extractSigningPayload(actual));
});
results['派生版: アドレス（公式ベクター）'] = compareAll(loadVectors('crypto/1.test-address.json'), vector =>
	vector.address_PublicTest === forkFacade.network.publicKeyToAddress(new fork.PublicKey(vector.publicKey)).toString());
results['派生版: 署名（公式ベクター、先頭500件）'] = compareAll(loadVectors('crypto/2.test-sign.json').slice(0, 500), vector =>
	vector.signature === new forkSymbol.KeyPair(new fork.PrivateKey(vector.privateKey)).sign(toBytes(vector.data)).toString());
results['派生版: モザイクID（公式ベクター、先頭500件）'] = compareAll(loadVectors('crypto/5.test-mosaic-id.json').slice(0, 500), vector =>
	BigInt(`0x${vector.mosaicId_PublicTest}`) === forkSymbol.generateMosaicId(new forkSymbol.Address(vector.address_PublicTest), vector.mosaicNonce));

results['手数料（送金、倍率100）'] = Object.fromEntries([0, 1, 3].map(count => {
	const descriptor = { type: 'transfer_transaction_v1', signerPublicKey: accountA.publicKey, recipientAddress: accountB.address, deadline: 1n };
	return [`連署${count}件`, {
		公式: String(officialSymbol.calculateTransactionFee(facade.transactionFactory.create(descriptor), 100, count)),
		派生版: String(forkSymbol.calculateTransactionFee(forkFacade.transactionFactory.create({ ...descriptor, signerPublicKey: accountA.publicKey.toString(), recipientAddress: accountB.address.toString() }), 100, count))
	}];
}));

const hdVectors = Object.values(loadVectors('crypto/6.test-hd-derivation.json')).flat().filter(({ mnemonic }) => mnemonic);
results['派生版: ニーモニックからの鍵導出（公式ベクター）'] = compareAll(hdVectors, vector => {
	const root = new fork.Bip32('ed25519').fromMnemonic(vector.mnemonic, vector.passphrase);
	return vector.rootPublicKey === new forkSymbol.KeyPair(root.privateKey).publicKey.toString()
		&& vector.childAccounts.every(child => child.publicKey === new forkSymbol.KeyPair(root.derivePath(child.path).privateKey).publicKey.toString());
});
const invalidMnemonic = Array(12).fill('abandon').join(' ');
results['不正なニーモニック（チェックサム不一致）を渡した場合'] = Object.fromEntries(Object.entries({ 公式: official, 派生版: fork }).map(([name, sdk]) =>
	[name, attempt(() => (new sdk.Bip32('ed25519').fromMnemonic(invalidMnemonic, '') ? 'エラーにならず、鍵を返す' : undefined))]));

const exportsOf = module => Object.keys(module).sort();
const difference = (lhs, rhs) => exportsOf(lhs).filter(name => !(name in rhs));
results['公開APIの差'] = {
	'公式だけ（.）': difference(official, fork),
	'派生版だけ（.）': difference(fork, official),
	'公式だけ（./symbol）': difference(officialSymbol, forkSymbol),
	'派生版だけ（./symbol）': difference(forkSymbol, officialSymbol)
};

const text = '検証用メッセージ';
const textBytes = new TextEncoder().encode(text);
const isSameText = result => result.isDecoded && text === new TextDecoder().decode(result.message);
const officialEncoderA = new officialSymbol.MessageEncoder(accountA.keyPair);
const officialEncoderB = new officialSymbol.MessageEncoder(accountB.keyPair);
const forkKeyPair = key => new forkSymbol.KeyPair(new fork.PrivateKey(key));
const forkEncoderB = new forkSymbol.MessageEncoder(forkKeyPair(KEY_B));
const forkEncoderA = new forkSymbol.MessageEncoder(forkKeyPair(KEY_A));
const forkKeyA = new fork.PublicKey(accountA.publicKey.toString());
const forkKeyB = new fork.PublicKey(accountB.publicKey.toString());
const brokenMessage = (() => {
	const message = officialEncoderA.encode(accountB.publicKey, textBytes);
	message[message.length - 1] ^= 1;
	return message;
})();
results['派生版: 暗号化'] = {
	公式で暗号化し派生版で復号: await attemptAsync(async () => isSameText(await forkEncoderB.tryDecode(forkKeyA, officialEncoderA.encode(accountB.publicKey, textBytes)))),
	派生版で暗号化し公式で復号: await attemptAsync(async () => isSameText(officialEncoderB.tryDecode(accountA.publicKey, await forkEncoderA.encode(forkKeyB, textBytes)))),
	'壊れた暗号文（公式、Node.js）': attempt(() => officialEncoderB.tryDecode(accountA.publicKey, brokenMessage).isDecoded),
	'壊れた暗号文（派生版、Node.js）': await attemptAsync(async () => (await forkEncoderB.tryDecode(forkKeyA, brokenMessage)).isDecoded)
};

// endregion

// region v2（SSSが使うSDK）と公式v3

const embedded = [1n, 2n].map(amount => facade.transactionFactory.createEmbedded({
	type: 'transfer_transaction_v1', signerPublicKey: accountA.publicKey, recipientAddress: accountB.address, mosaics: [{ mosaicId: 0x7CDF3B117A3C40CCn, amount }]
}));
const createAggregate = (kind, version) => facade.transactionFactory.create({
	type: `aggregate_${kind}_transaction_v${version}`, signerPublicKey: accountA.publicKey, fee: 2000000n, deadline: 41998024783n,
	transactionsHash: officialSymbol.SymbolFacade.hashEmbeddedTransactions(embedded), transactions: embedded
});
const withRealisticHeader = payload => {
	const transaction = deserialize(payload);
	transaction.fee = new officialSymbol.models.Amount(2000000n);
	transaction.deadline = new officialSymbol.models.Timestamp(41998024783n);
	return toHex(transaction.serialize());
};
const bodyOf = payload => payload.slice(108 * 2);

const messages = {
	'空': new Uint8Array(),
	'平文（0x00とUTF-8）': Uint8Array.from([0, ...textBytes]),
	'印（0x00）だけ': Uint8Array.from([0]),
	'0x00とUTF-8ではないバイト列': Uint8Array.from([0, 0xFF, 0x80]),
	'印のないUTF-8': new TextEncoder().encode('abc'),
	'v3のencodeの出力': officialEncoderA.encode(accountB.publicKey, textBytes),
	'v3のencodeDeprecatedの出力': officialEncoderA.encodeDeprecated(accountB.publicKey, textBytes),
	'委任ハーベストの要求（132バイト）': officialEncoderA.encodePersistentHarvestingDelegation(
		accountB.publicKey, new officialSymbol.KeyPair(new official.PrivateKey(KEY_A)), new officialSymbol.KeyPair(new official.PrivateKey(KEY_B))
	)
};

for (const [version, v2] of Object.entries(v2Versions)) {
	const v2A = v2.Account.createFromPrivateKey(KEY_A, TESTNET);
	const v2B = v2.Account.createFromPrivateKey(KEY_B, TESTNET);

	// SSSと同じ「ペイロードから復元して署名する」処理を、全種別のベクターで行う
	// ベクターの期限と手数料は、v2が数値に変換できない大きさなので、現実的な値に置き換える
	const failures = {};
	for (const { payload: original, schema_name: schema } of transactions) {
		const payload = withRealisticHeader(original);
		const outcome = attempt(() => {
			const signed = v2A.sign(v2.TransactionMapping.createFromPayload(payload), seed);
			const transaction = deserialize(signed.payload);
			if (bodyOf(payload) !== bodyOf(signed.payload))
				return '本体が変わる';
			if (!facade.verifyTransaction(transaction, new official.Signature(transaction.signature.bytes)))
				return '署名が無効';
			return facade.hashTransaction(transaction).toString() === signed.hash ? true : 'ハッシュが不一致';
		});
		if (true !== outcome)
			(failures[`${schema}: ${outcome}`] ??= []).push(schema);
	}
	results[`v2 ${version}: 復元して署名（公式ベクター${transactions.length}件）`] = {
		成功: transactions.length - Object.values(failures).flat().length,
		失敗: Object.fromEntries(Object.entries(failures).map(([key, value]) => [key, value.length]))
	};

	// 転送のメッセージが、復元と再シリアライズで保たれるか
	const isBodyKept = transaction => attempt(() => {
		const payload = toHex(transaction.serialize());
		return bodyOf(payload) === bodyOf(v2A.sign(v2.TransactionMapping.createFromPayload(payload), seed).payload);
	});
	results[`v2 ${version}: メッセージの保持`] = Object.fromEntries(Object.entries(messages).map(([name, message]) => {
		const descriptor = { type: 'transfer_transaction_v1', signerPublicKey: accountA.publicKey, recipientAddress: accountB.address, message };
		const inner = facade.transactionFactory.createEmbedded(descriptor);
		return [name, {
			転送: isBodyKept(facade.transactionFactory.create({ ...descriptor, fee: 1n, deadline: 1n })),
			アグリゲートv3の内部: isBodyKept(facade.transactionFactory.create({
				type: 'aggregate_complete_transaction_v3', signerPublicKey: accountA.publicKey, fee: 1n, deadline: 1n,
				transactionsHash: officialSymbol.SymbolFacade.hashEmbeddedTransactions([inner]), transactions: [inner]
			}))
		}];
	}));

	// 依頼した公開鍵と異なるアカウントで署名された場合
	const transfer = facade.transactionFactory.create({ type: 'transfer_transaction_v1', signerPublicKey: accountA.publicKey, recipientAddress: accountB.address, fee: 1n, deadline: 1n });
	const signedByOther = deserialize(v2B.sign(v2.TransactionMapping.createFromPayload(toHex(transfer.serialize())), seed).payload);
	results[`v2 ${version}: 依頼と異なるアカウントで署名`] = {
		署名者がBに置き換わる: signedByOther.signerPublicKey.toString() === accountB.publicKey.toString(),
		公式v3の署名検証: facade.verifyTransaction(signedByOther, new official.Signature(signedByOther.signature.bytes))
	};

	// 連署。SSSは復元したトランザクションをserialize()し直してからハッシュを計算する
	results[`v2 ${version}: 連署`] = Object.fromEntries([2, 3].map(aggregateVersion => {
		const aggregate = createAggregate('bonded', aggregateVersion);
		facade.transactionFactory.static.attachSignature(aggregate, accountA.signTransaction(aggregate));
		const hash = facade.hashTransaction(aggregate);
		return [`アグリゲートv${aggregateVersion}`, attempt(() => {
			const mapped = v2.TransactionMapping.createFromPayload(toHex(aggregate.serialize()));
			const reserialized = mapped.serialize();
			const cosignature = v2.CosignatureTransaction.signTransactionPayload(v2B, reserialized, seed);
			return {
				復元で元の署名が保たれる: reserialized.slice(16, 144) === aggregate.signature.toString(),
				対象のハッシュが公式v3と一致: cosignature.parentHash === hash.toString(),
				連署が有効: new officialSymbol.Verifier(accountB.publicKey).verify(hash.bytes, new official.Signature(cosignature.signature))
			};
		})];
	}));

	const plain = message => message?.payload;
	const encryptedByV2 = attempt(() => v2A.encryptMessage(text, v2B.publicAccount).payload);
	const encryptedByV3 = toHex(officialEncoderA.encode(accountB.publicKey, textBytes));
	const deprecatedByV3 = new TextDecoder().decode(officialEncoderA.encodeDeprecated(accountB.publicKey, textBytes).subarray(1));
	results[`v2 ${version}: 暗号化`] = {
		v2が返す文字列の先頭に01が付く: encryptedByV2.length === (1 + 16 + 12 + textBytes.length) * 2,
		'v2で暗号化し、01を補ったバイト列をv3のtryDecodeで復号': attempt(() => isSameText(officialEncoderB.tryDecode(accountA.publicKey, toBytes(`01${encryptedByV2}`)))),
		'v2の送信形式（01と16進文字列）をv3のtryDecodeで復号': attempt(() => isSameText(officialEncoderB.tryDecode(accountA.publicKey, Uint8Array.from([1, ...new TextEncoder().encode(encryptedByV2)])))),
		'v2の送信形式をv3のtryDecodeDeprecatedで復号': attempt(() => isSameText(officialEncoderB.tryDecodeDeprecated(accountA.publicKey, Uint8Array.from([1, ...new TextEncoder().encode(encryptedByV2)])))),
		'v3のencodeの出力から先頭の01を除き、v2で復号': attempt(() => text === plain(v2B.decryptMessage(new v2.EncryptedMessage(encryptedByV3.slice(2)), v2A.publicAccount))),
		'v3のencodeの出力をそのままv2で復号': attempt(() => text === plain(v2B.decryptMessage(new v2.EncryptedMessage(encryptedByV3), v2A.publicAccount))),
		'v3のencodeDeprecatedの出力から先頭の01を除き、v2で復号': attempt(() => text === plain(v2B.decryptMessage(new v2.EncryptedMessage(deprecatedByV3), v2A.publicAccount)))
	};
}

// endregion

// region 署名検証だけで検出できる改変の範囲

const signed = createAggregate('complete', 3);
facade.transactionFactory.static.attachSignature(signed, accountA.signTransaction(signed));
const signedBytes = signed.serialize();
const layout = { '手数料（署名対象）': 112, '埋め込みトランザクションの内容': signedBytes.length - 8, '本体の予約領域（104バイト目から）': 104, '先頭の予約領域（4バイト目から）': 4 };
const inspect = bytes => attempt(() => {
	const transaction = deserialize(toHex(bytes));
	return {
		署名検証: facade.verifyTransaction(transaction, new official.Signature(transaction.signature.bytes)),
		ハッシュが元と同じ: facade.hashTransaction(transaction).toString() === facade.hashTransaction(signed).toString(),
		transactionsHashの再計算が一致: officialSymbol.SymbolFacade.hashEmbeddedTransactions(transaction.transactions).toString() === transaction.transactionsHash.toString()
	};
});
results['アグリゲートv3を署名後に改変'] = { 改変なし: inspect(signedBytes) };
Object.entries(layout).forEach(([name, offset]) => {
	const bytes = new Uint8Array(signedBytes);
	bytes[offset] ^= 1;
	results['アグリゲートv3を署名後に改変'][name] = inspect(bytes);
});

// 別人の連署を、誤った署名のまま追加した場合
const withCosignature = deserialize(toHex(signedBytes));
const cosignature = facade.cosignTransaction(accountB.keyPair, signed);
cosignature.signature = new officialSymbol.models.Signature(new Uint8Array(64));
withCosignature.cosignatures.push(cosignature);
results['アグリゲートv3を署名後に改変']['無効な連署を追加'] = inspect(withCosignature.serialize());

// endregion

const output = JSON.stringify(results, undefined, '\t');
fs.mkdirSync(path.join(import.meta.dirname, 'results'), { recursive: true });
fs.writeFileSync(path.join(import.meta.dirname, 'results/node.json'), `${output}\n`);
console.log(output);
