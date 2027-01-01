import { Hash256, PublicKey, Signature } from 'sdk-internal/CryptoTypes.js';
import { Verifier } from 'sdk-internal/symbol/KeyPair.js';
import { Network } from 'sdk-internal/symbol/Network.js';
import TransactionFactory from 'sdk-internal/symbol/TransactionFactory.js';
import { MerkleHashBuilder } from 'sdk-internal/symbol/merkle.js';
import { sha3_256 } from '@noble/hashes/sha3.js';

const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const run = input => {
	const network = Network.NETWORKS.find(candidate => input.network === candidate.name);
	const factory = new TransactionFactory(network);

	// SymbolFacade.hashEmbeddedTransactions と同じ計算に必要なモジュールを到達可能にする
	const embedded = input.embeddedDescriptors.map(descriptor => factory.createEmbedded(descriptor));
	const builder = new MerkleHashBuilder();
	embedded.forEach(transaction => { builder.update(new Hash256(sha3_256(transaction.serialize()))); });
	const transactionsHash = builder.final();

	const aggregate = factory.create({ ...input.aggregateDescriptor, transactionsHash, transactions: embedded });
	const payload = aggregate.serialize();
	const verifier = new Verifier(new PublicKey(input.publicKey));
	return {
		transactionsHash: transactionsHash.toString(),
		payload: toHex(payload),
		isVerified: verifier.verify(new TextEncoder().encode(input.message), new Signature(input.messageSignature))
	};
};
globalThis.__bench = run;
