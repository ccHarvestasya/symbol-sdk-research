import * as core from 'symbol-sdk';
import * as nem from 'symbol-sdk/nem';
import * as symbol from 'symbol-sdk/symbol';

// 名前空間ごと公開し、すべてのexportを到達可能にする
globalThis.__sdk = { core, nem, symbol };
const run = input => {
	const facade = new symbol.SymbolFacade(input.network);
	const transaction = facade.transactionFactory.create(input.descriptor);
	return { payload: core.utils.uint8ToHex(transaction.serialize()) };
};
globalThis.__bench = run;
