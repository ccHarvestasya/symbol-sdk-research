import { PrivateKey } from 'symbol-sdk';
import { Address, KeyPair, MessageEncoder, SymbolFacade, generateMosaicAliasId, generateMosaicId } from 'symbol-sdk/symbol';

// 公式READMEに掲載されているテスト用の秘密鍵。実際の資産には使わない
const testPrivateKey = 'EDB671EB741BD676969D8A035271D1EE5E75DF33278083D877F23615EB839FEC';
const testPrivateKey2 = '0000000000000000000000000000000000000000000000000000000000000001';

const network = 'testnet';
const facade = new SymbolFacade(network);
const keyPair = new KeyPair(new PrivateKey(testPrivateKey));
const publicKey = keyPair.publicKey.toString();
const recipientAddress = facade.network.publicKeyToAddress(new KeyPair(new PrivateKey(testPrivateKey2)).publicKey).toString();

const toHex = bytes => Buffer.from(bytes).toString('hex').toUpperCase();
const message = 'バンドル検証';
const transfer = {
	type: 'transfer_transaction_v1',
	recipientAddress,
	mosaics: [{ mosaicId: 0x7CDF3B117A3C40CCn, amount: 1000000n }]
};

export const input = {
	network,
	networkIdentifier: facade.network.identifier,
	publicKey,
	recipientAddressHex: toHex(new Address(recipientAddress).bytes),
	descriptor: { ...transfer, signerPublicKey: publicKey, fee: 1000000n, deadline: 41998024783n },
	embeddedDescriptors: [1n, 2n, 3n].map(amount => ({
		...transfer, signerPublicKey: publicKey, mosaics: [{ mosaicId: 0x7CDF3B117A3C40CCn, amount }]
	})),
	aggregateDescriptor: {
		type: 'aggregate_complete_transaction_v3', signerPublicKey: publicKey, fee: 2000000n, deadline: 41998024783n
	},
	testPrivateKey,
	testPrivateKey2,
	nonce: 123456,
	namespaceName: 'symbol.xym',
	message,
	messageSignature: keyPair.sign(new TextEncoder().encode(message)).toString()
};

// 期待値は、Node.jsで配布版のSDKを直接実行して作る
const transaction = facade.transactionFactory.create(input.descriptor);
const payload = toHex(transaction.serialize());
const hash = facade.hashTransaction(transaction).toString();
const embedded = input.embeddedDescriptors.map(descriptor => facade.transactionFactory.createEmbedded(descriptor));
const transactionsHash = SymbolFacade.hashEmbeddedTransactions(embedded);
const aggregatePayload = toHex(facade.transactionFactory.create({
	...input.aggregateDescriptor, transactionsHash, transactions: embedded
}).serialize());
const address = facade.network.publicKeyToAddress(keyPair.publicKey);
const addressId = {
	address: address.toString(),
	isValid: true,
	mosaicId: generateMosaicId(address, input.nonce).toString(16),
	namespaceId: generateMosaicAliasId(input.namespaceName).toString(16)
};
const encoded = new MessageEncoder(keyPair).encode(keyPair.publicKey, new TextEncoder().encode(message));
if (!new MessageEncoder(keyPair).tryDecode(keyPair.publicKey, encoded).isDecoded)
	throw new Error('Node.jsでの暗号化の往復に失敗');

const hashed = { transactionsHash: transactionsHash.toString(), payload: aggregatePayload };
const expectedByOfficial = {
	baseline: undefined,
	'pub-all': { payload },
	'pub-symbol-all': { payloadJson: facade.transactionFactory.static.toJson(transaction) },
	'pub-core': { publicKey },
	'pub-facade': { payload, hash, signingPayload: toHex(facade.extractSigningPayload(transaction)) },
	'pub-facade-sign': { signature: facade.signTransaction(keyPair, transaction).toString(), hash },
	'pub-models': { payload },
	'pub-tx': { payload, roundTrip: payload },
	'pub-address-id': addressId,
	'pub-message': { isDecoded: true, message },
	'pub-wallet': { ...hashed, isVerified: true, isDecoded: true, message },
	'int-wallet': { ...hashed, isVerified: true, isDecoded: true, message },
	'int-models': { payload },
	'int-tx': { payload, roundTrip: payload },
	'int-tx-hash': hashed,
	'int-tx-hash-verify': { ...hashed, isVerified: true },
	'int-address-id': addressId
};

// 派生版の期待値にも、公式SDKの結果を使う
export const expected = {
	...expectedByOfficial,
	...Object.fromEntries(Object.entries(expectedByOfficial).filter(([id]) => id.startsWith('pub-')).map(([id, value]) => [id.replace('pub-', 'fork-'), value]))
};
