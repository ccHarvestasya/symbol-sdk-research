import * as symbol from '@nemnesia/symbol-sdk/symbol';

globalThis.__sdk = { symbol };
const run = input => {
	const facade = new symbol.SymbolFacade(input.network);
	const transaction = facade.transactionFactory.create(input.descriptor);
	return { payloadJson: facade.transactionFactory.static.toJson(transaction) };
};
globalThis.__bench = run;
