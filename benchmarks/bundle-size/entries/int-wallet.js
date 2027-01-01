import { Hash256, PrivateKey, PublicKey, Signature } from 'sdk-internal/CryptoTypes.js';
import { KeyPair, Verifier } from 'sdk-internal/symbol/KeyPair.js';
import MessageEncoder from 'sdk-internal/symbol/MessageEncoder.js';
import { Network } from 'sdk-internal/symbol/Network.js';
import TransactionFactory from 'sdk-internal/symbol/TransactionFactory.js';
import { MerkleHashBuilder } from 'sdk-internal/symbol/merkle.js';
import { sha3_256 } from '@noble/hashes/sha3.js';

// pub-walletと同じ処理を、SymbolFacadeを使わずに行う
const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const run = async input => {
	const factory = new TransactionFactory(Network.NETWORKS.find(candidate => input.network === candidate.name));
	const embedded = input.embeddedDescriptors.map(descriptor => factory.createEmbedded(descriptor));
	const builder = new MerkleHashBuilder();
	embedded.forEach(transaction => { builder.update(new Hash256(sha3_256(transaction.serialize()))); });
	const transactionsHash = builder.final();
	const aggregate = factory.create({ ...input.aggregateDescriptor, transactionsHash, transactions: embedded });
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
