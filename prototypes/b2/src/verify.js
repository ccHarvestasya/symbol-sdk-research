// 署名検証。署名の計算はブラウザ標準のWeb Cryptoで行う。
// Web Cryptoは、ノードと公式SDKが拒否する公開鍵の一部を受け入れるため、先に公開鍵を検査する。
import { ed25519 } from '@noble/curves/ed25519.js';

/** 公開鍵が正規の表現で、単位元ではなく、主要な部分群に属するか。 */
export const isAcceptablePublicKey = publicKey => {
	try {
		const point = ed25519.Point.fromBytes(publicKey, false);
		return !point.is0() && point.isTorsionFree();
	} catch {
		return false;
	}
};

/** Ed25519の署名を検証する。連署ではmessageにトランザクションハッシュを渡す。 */
export const verifySignature = async (publicKey, message, signature) => {
	if (32 !== publicKey.length || 64 !== signature.length || !isAcceptablePublicKey(publicKey))
		return false;

	const key = await crypto.subtle.importKey('raw', publicKey, { name: 'Ed25519' }, false, ['verify']);
	return crypto.subtle.verify({ name: 'Ed25519' }, key, signature, message);
};
