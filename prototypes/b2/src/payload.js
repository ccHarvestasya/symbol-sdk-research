// 署名とハッシュの対象範囲。シリアライズ済みのトランザクション（バイト列）だけを扱う。
// 範囲の定義は、公式SDK 3.3.3のSymbolFacadeと同じ結果になることを tests/prototype-b2 で確かめる。
import { sha3_256 } from '@noble/hashes/sha3.js';

const SIGNATURE_OFFSET = 8;
const SIGNER_OFFSET = 72;
const BODY_OFFSET = 108;
const TYPE_OFFSET = 110;
const MINIMUM_SIZE = 128;

const AGGREGATE_TYPES = [0x4141, 0x4241]; // コンプリート、ボンデッド
const AGGREGATE_V3_SIGNED_SIZE = 56; // 版と種別4、手数料8、期限8、transactionsHash 32、payloadSize 4
const AGGREGATE_V1_SIGNED_SIZE = 52; // 版1と2では、payloadSizeを含まない

const concat = (...arrays) => {
	const result = new Uint8Array(arrays.reduce((size, array) => size + array.length, 0));
	let offset = 0;
	for (const array of arrays) {
		result.set(array, offset);
		offset += array.length;
	}
	return result;
};
const assertBytes = (value, size, name) => {
	if (!(value instanceof Uint8Array) || (undefined !== size && size !== value.length))
		throw new TypeError(`${name}は${size ?? ''}バイトのUint8Arrayにしてください`);
};

/** 署名の対象になる範囲を返す。アグリゲートの内部トランザクションと連署は含まれない。 */
const signedRange = payload => {
	assertBytes(payload, undefined, 'payload');
	if (MINIMUM_SIZE > payload.length)
		throw new RangeError('payloadがトランザクションとして短すぎます');

	const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
	if (view.getUint32(0, true) !== payload.length)
		throw new RangeError('先頭のサイズと、payloadの長さが一致しません');

	if (!AGGREGATE_TYPES.includes(view.getUint16(TYPE_OFFSET, true)))
		return payload.subarray(BODY_OFFSET);

	const end = BODY_OFFSET + (3 <= payload[BODY_OFFSET] ? AGGREGATE_V3_SIGNED_SIZE : AGGREGATE_V1_SIGNED_SIZE);
	if (end > payload.length)
		throw new RangeError('payloadがアグリゲートとして短すぎます');

	return payload.subarray(BODY_OFFSET, end);
};

/** 署名されるバイト列を返す。 */
export const extractSigningPayload = (generationHash, payload) => {
	assertBytes(generationHash, 32, 'generationHash');
	return concat(generationHash, signedRange(payload));
};

/** トランザクションハッシュを返す。署名と署名者の公開鍵を含めて計算するため、署名済みのpayloadを渡す。 */
export const hashTransaction = (generationHash, payload) => {
	assertBytes(generationHash, 32, 'generationHash');
	const range = signedRange(payload);
	return sha3_256(concat(
		payload.subarray(SIGNATURE_OFFSET, SIGNER_OFFSET),
		payload.subarray(SIGNER_OFFSET, SIGNER_OFFSET + 32),
		generationHash,
		range
	));
};

/** アグリゲートのtransactionsHashを、シリアライズ済みの内部トランザクションから計算する。 */
export const hashEmbeddedTransactions = embeddedPayloads => {
	let hashes = embeddedPayloads.map(payload => sha3_256(payload));
	if (!hashes.length)
		return new Uint8Array(32);

	while (1 < hashes.length) {
		const parents = [];
		for (let i = 0; i < hashes.length; i += 2)
			parents.push(sha3_256(concat(hashes[i], hashes[i + 1] ?? hashes[i])));

		hashes = parents;
	}
	return hashes[0];
};
