import { PublicKey } from 'sdk-internal/CryptoTypes.js';
import { Network } from 'sdk-internal/symbol/Network.js';
import { generateMosaicAliasId, generateMosaicId } from 'sdk-internal/symbol/idGenerator.js';

const run = input => {
	const network = Network.NETWORKS.find(candidate => input.network === candidate.name);
	const address = network.publicKeyToAddress(new PublicKey(input.publicKey));
	return {
		address: address.toString(),
		isValid: network.isValidAddressString(address.toString()),
		mosaicId: generateMosaicId(address, input.nonce).toString(16),
		namespaceId: generateMosaicAliasId(input.namespaceName).toString(16)
	};
};
globalThis.__bench = run;
