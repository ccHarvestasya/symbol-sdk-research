import { SymbolFacade } from '@nemnesia/symbol-sdk/symbol';

const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const run = input => {
	const facade = new SymbolFacade(input.network);
	const transaction = facade.transactionFactory.create(input.descriptor);
	return {
		payload: toHex(transaction.serialize()),
		hash: facade.hashTransaction(transaction).toString(),
		signingPayload: toHex(facade.extractSigningPayload(transaction))
	};
};
globalThis.__bench = run;
