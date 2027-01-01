// benchmarks/bundle-size の pub-facade と同じ処理。署名検証は使わない
import { Network, SymbolTransactionFactory, extractSigningPayload, hashTransaction } from '../src/index.js';

const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
globalThis.__bench = input => {
	const network = Network.NETWORKS.find(candidate => input.network === candidate.name);
	const payload = new SymbolTransactionFactory(network).create(input.descriptor).serialize();
	const generationHash = network.generationHashSeed.bytes;
	return {
		payload: toHex(payload),
		hash: toHex(hashTransaction(generationHash, payload)),
		signingPayload: toHex(extractSigningPayload(generationHash, payload))
	};
};
