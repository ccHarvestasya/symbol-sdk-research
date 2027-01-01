import { PublicKey } from '@nemnesia/symbol-sdk';
import { Network, generateMosaicAliasId, generateMosaicId } from '@nemnesia/symbol-sdk/symbol';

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
