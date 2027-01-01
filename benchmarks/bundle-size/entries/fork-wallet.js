import { PrivateKey, PublicKey, Signature } from '@nemnesia/symbol-sdk';
import { KeyPair, MessageEncoder, SymbolFacade, Verifier } from '@nemnesia/symbol-sdk/symbol';

// 暗号化もSDKに含めた場合の機能一式。作成、ハッシュ、署名対象、署名検証、メッセージの暗号化と復号
const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const run = async input => {
	const facade = new SymbolFacade(input.network);
	const embedded = input.embeddedDescriptors.map(descriptor => facade.transactionFactory.createEmbedded(descriptor));
	const transactionsHash = SymbolFacade.hashEmbeddedTransactions(embedded);
	const aggregate = facade.transactionFactory.create({ ...input.aggregateDescriptor, transactionsHash, transactions: embedded });
	const message = new TextEncoder().encode(input.message);
	const sender = new KeyPair(new PrivateKey(input.testPrivateKey));
	const recipient = new KeyPair(new PrivateKey(input.testPrivateKey2));
	const encoded = await new MessageEncoder(sender).encode(recipient.publicKey, message);
	const decoded = await new MessageEncoder(recipient).tryDecode(sender.publicKey, encoded);
	return {
		transactionsHash: transactionsHash.toString(),
		payload: toHex(aggregate.serialize()),
		isVerified: new Verifier(new PublicKey(input.publicKey)).verify(message, new Signature(input.messageSignature)),
		isDecoded: decoded.isDecoded,
		message: new TextDecoder().decode(decoded.message)
	};
};
globalThis.__bench = run;
