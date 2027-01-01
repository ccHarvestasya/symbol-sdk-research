globalThis.__verify = async (publicKey, message, signature) => {
	const key = await crypto.subtle.importKey('raw', publicKey, { name: 'Ed25519' }, false, ['verify']);
	return crypto.subtle.verify({ name: 'Ed25519' }, key, signature, message);
};
