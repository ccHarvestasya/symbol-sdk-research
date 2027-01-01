import { PrivateKey } from '@nemnesia/symbol-sdk';
import { SymbolFacade } from '@nemnesia/symbol-sdk/symbol';

const run = input => {
	const facade = new SymbolFacade(input.network);
	const transaction = facade.transactionFactory.create(input.descriptor);
	const account = facade.createAccount(new PrivateKey(input.testPrivateKey));
	const signature = account.signTransaction(transaction);
	return { signature: signature.toString(), hash: facade.hashTransaction(transaction).toString() };
};
globalThis.__bench = run;
