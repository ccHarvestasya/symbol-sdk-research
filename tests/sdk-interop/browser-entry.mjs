// 派生版のMessageEncoderを、ブラウザのWeb Cryptoで確かめる
import { PrivateKey, PublicKey } from '@nemnesia/symbol-sdk';
import { KeyPair, MessageEncoder } from '@nemnesia/symbol-sdk/symbol';

globalThis.__check = async ({ keyA, keyB }) => {
	const a = new KeyPair(new PrivateKey(keyA));
	const b = new KeyPair(new PrivateKey(keyB));
	const encoded = await new MessageEncoder(a).encode(new PublicKey(b.publicKey.bytes), new TextEncoder().encode('test'));
	const decode = async message => {
		try {
			return { isDecoded: (await new MessageEncoder(b).tryDecode(a.publicKey, message)).isDecoded };
		} catch (error) {
			return { 例外: `${error.name}: "${error.message}"` };
		}
	};
	const broken = new Uint8Array(encoded);
	broken[broken.length - 1] ^= 1;
	return { isSecureContext: globalThis.isSecureContext, 正しい暗号文: await decode(encoded), 壊れた暗号文: await decode(broken) };
};
