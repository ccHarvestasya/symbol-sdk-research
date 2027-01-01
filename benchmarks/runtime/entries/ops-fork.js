import { SymbolFacade } from '@nemnesia/symbol-sdk/symbol';

const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
globalThis.__ops = input => {
	const facade = new SymbolFacade(input.network);
	const T1 = () => facade.transactionFactory.create(input.descriptor).serialize();
	const T2 = () => {
		const transactions = input.aggregate100.map(descriptor => facade.transactionFactory.createEmbedded(descriptor));
		const transactionsHash = SymbolFacade.hashEmbeddedTransactions(transactions);
		return facade.transactionFactory.create({ ...input.aggregateDescriptor, transactionsHash, transactions }).serialize();
	};
	const payload = T2();
	const T3 = () => facade.hashTransaction(facade.transactionFactory.static.deserialize(payload));
	return { tasks: { T1, T2, T3 }, check: () => ({ T1: toHex(T1()), T2: toHex(T2()), T3: T3().toString() }) };
};
