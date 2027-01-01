import { PrivateKey } from 'symbol-sdk';
import { KeyPair, MessageEncoder } from 'symbol-sdk/symbol';

const run = input => {
	const sender = new KeyPair(new PrivateKey(input.testPrivateKey));
	const recipient = new KeyPair(new PrivateKey(input.testPrivateKey2));
	const encoded = new MessageEncoder(sender).encode(recipient.publicKey, new TextEncoder().encode(input.message));
	const result = new MessageEncoder(recipient).tryDecode(sender.publicKey, encoded);
	return { isDecoded: result.isDecoded, message: new TextDecoder().decode(result.message) };
};
globalThis.__bench = run;
