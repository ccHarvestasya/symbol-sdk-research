import { Network } from 'sdk-internal/symbol/Network.js';
import TransactionFactory from 'sdk-internal/symbol/TransactionFactory.js';

const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const run = input => {
	const network = Network.NETWORKS.find(candidate => input.network === candidate.name);
	const payload = new TransactionFactory(network).create(input.descriptor).serialize();
	return { payload: toHex(payload), roundTrip: toHex(TransactionFactory.deserialize(payload).serialize()) };
};
globalThis.__bench = run;
