import { PrivateKey } from '@nemnesia/symbol-sdk';
import { KeyPair, MessageEncoder } from '@nemnesia/symbol-sdk/symbol';

const run = async input => {
	const sender = new KeyPair(new PrivateKey(input.testPrivateKey));
	const recipient = new KeyPair(new PrivateKey(input.testPrivateKey2));
	const encoded = await new MessageEncoder(sender).encode(recipient.publicKey, new TextEncoder().encode(input.message));
	const result = await new MessageEncoder(recipient).tryDecode(sender.publicKey, encoded);
	return { isDecoded: result.isDecoded, message: new TextDecoder().decode(result.message) };
};
globalThis.__bench = run;
