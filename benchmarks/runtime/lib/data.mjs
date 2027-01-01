// 計測の入力と期待値。期待値は、Node.jsで実行した公式SDKの結果から作る
import { b2Root, bundleSizeRoot } from './common.mjs';
import { expected as loadExpected, input } from '../../bundle-size/lib/input.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const resolveSdk = createRequire(path.join(bundleSizeRoot, 'package.json')).resolve;
const importSdk = name => import(pathToFileURL(resolveSdk(name)));
const { PrivateKey, PublicKey, Signature } = await importSdk('symbol-sdk');
const { KeyPair, SymbolFacade, Verifier } = await importSdk('symbol-sdk/symbol');

const toHex = bytes => Buffer.from(bytes).toString('hex').toUpperCase();
const toBytes = hex => Uint8Array.from(Buffer.from(hex, 'hex'));
const facade = new SymbolFacade(input.network);
const keyPair = new KeyPair(new PrivateKey(input.testPrivateKey));

const aggregate100 = Array.from({ length: 100 }, (_, i) => ({
	...input.embeddedDescriptors[0], mosaics: [{ ...input.embeddedDescriptors[0].mosaics[0], amount: BigInt(i + 1) }]
}));
const transfer = facade.transactionFactory.create(input.descriptor);
const embedded = aggregate100.map(descriptor => facade.transactionFactory.createEmbedded(descriptor));
const aggregate = facade.transactionFactory.create({
	...input.aggregateDescriptor, transactionsHash: SymbolFacade.hashEmbeddedTransactions(embedded), transactions: embedded
});
const message = facade.extractSigningPayload(transfer);

const inputs = {
	load: input,
	memory: input,
	ops: { ...input, aggregate100 },
	verify: { verification: { publicKey: input.publicKey, message: toHex(message), signature: facade.signTransaction(keyPair, transfer).toString() } }
};
export const expectedFor = (mode, scenario) => ({
	load: loadExpected[scenario],
	memory: loadExpected[scenario],
	ops: { T1: toHex(transfer.serialize()), T2: toHex(aggregate.serialize()), T3: facade.hashTransaction(aggregate).toString() },
	verify: true
}[mode]);

// 署名検証の判定を比べるための入力（計測仕様 7章）
const ORDER = 2n ** 252n + 27742317777372353535851937790883648493n;
const PRIME = 2n ** 255n - 19n;
const littleEndian = value => Uint8Array.from({ length: 32 }, (_, i) => Number((value >> BigInt(8 * i)) & 0xFFn));
const readLittleEndian = bytes => bytes.reduceRight((value, byte) => (value << 8n) | BigInt(byte), 0n);
const flip = (hex, bit) => {
	const bytes = toBytes(hex);
	bytes[bit >> 3] ^= 1 << (bit & 7);
	return toHex(bytes);
};
// 主要な部分群に属さない公開鍵（通常の点に、位数の小さい点を足したもの）。STEP 5で追加
const createMixedOrderCases = async () => {
	const importCurves = name => import(pathToFileURL(createRequire(path.join(b2Root, 'package.json')).resolve(name)));
	const { ed25519 } = await importCurves('@noble/curves/ed25519.js');
	const { Point } = ed25519;
	const scalar = 12345678901234567890n;
	const torsion = Point.fromHex('26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc05');
	const r = Point.BASE.multiply(987654321n).toBytes();
	return [[8, torsion], [4, torsion.multiply(2n)], [2, torsion.multiply(4n)]].flatMap(([order, point]) => {
		const publicKey = Point.BASE.multiply(scalar).add(point).toBytes();
		return Array.from({ length: 64 }, (_, i) => {
			const digest = crypto.createHash('sha512').update(r).update(publicKey).update(Uint8Array.of(i)).digest();
			const s = (987654321n + (readLittleEndian(digest) % ORDER) * scalar) % ORDER;
			return { group: `主要な部分群に属さない公開鍵（位数${order}の点を加算）`, publicKey: toHex(publicKey), message: toHex([i]), signature: toHex(r) + toHex(littleEndian(s)) };
		});
	});
};
export const loadCases = async (symbolRepo, { hasMixedOrder = false } = {}) => {
	const vectors = JSON.parse(fs.readFileSync(path.join(symbolRepo, 'tests/vectors/symbol/crypto/2.test-sign.json'))).slice(0, 500);
	const cases = vectors.map(vector => ({ group: '公式ベクター', publicKey: vector.publicKey, message: vector.data, signature: vector.signature }));
	vectors.slice(0, 100).forEach((vector, i) => {
		const base = { publicKey: vector.publicKey, message: vector.data, signature: vector.signature };
		cases.push({ ...base, group: '署名のRを1ビット変更', signature: flip(vector.signature, i * 2) });
		cases.push({ ...base, group: '署名のSを1ビット変更', signature: flip(vector.signature, 256 + i * 2) });
		cases.push({ ...base, group: '公開鍵を1ビット変更', publicKey: flip(vector.publicKey, i * 2) });
		if (vector.data.length)
			cases.push({ ...base, group: 'メッセージを1ビット変更', message: flip(vector.data, i % (vector.data.length * 4)) });
		const s = readLittleEndian(toBytes(vector.signature).subarray(32));
		cases.push({ ...base, group: 'Sに群の位数を加算（正規の範囲外）', signature: vector.signature.slice(0, 64) + toHex(littleEndian(s + ORDER)) });
	});
	// 位数の小さい点。Sを0、Rを中立元とすると、点の検査をしない実装では有効になりうる
	const identity = toHex(littleEndian(1n));
	const points = {
		すべて0: '00'.repeat(32),
		'中立元（位数1）': identity,
		'位数2の点': toHex(littleEndian(PRIME - 1n)),
		'位数4の点': `${'00'.repeat(31)}80`,
		'位数8の点': '26E8958FC2B227B045C3F489F2EF98F0D5DFAC05D3C63339B13802886D53FC05',
		'中立元の正規でない表現': toHex(littleEndian(PRIME + 1n))
	};
	for (const [name, publicKey] of Object.entries(points)) {
		for (let i = 0; 16 > i; ++i) {
			cases.push({
				group: `公開鍵が特殊な値: ${name}`, publicKey, message: toHex([i]), signature: identity + '00'.repeat(32)
			});
		}
	}
	if (hasMixedOrder)
		cases.push(...await createMixedOrderCases());

	const expected = cases.map(({ publicKey, message: data, signature }) => {
		try {
			return new Verifier(new PublicKey(publicKey)).verify(toBytes(data), new Signature(signature));
		} catch (error) {
			return `例外: ${error.name}`;
		}
	});
	inputs.judge = { cases };
	return { cases, expected };
};
export const serializeInput = mode => JSON.stringify(inputs[mode], (_, value) => ('bigint' === typeof value ? { $bigint: value.toString() } : value));
