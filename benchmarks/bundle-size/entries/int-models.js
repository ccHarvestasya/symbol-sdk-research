import * as models from 'sdk-internal/symbol/models.js';

const toHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const toBytes = hex => Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16));
const run = input => {
	const transaction = new models.TransferTransactionV1();
	transaction.network = new models.NetworkType(input.networkIdentifier);
	transaction.signerPublicKey = new models.PublicKey(toBytes(input.publicKey));
	transaction.fee = new models.Amount(input.descriptor.fee);
	transaction.deadline = new models.Timestamp(input.descriptor.deadline);
	transaction.recipientAddress = new models.UnresolvedAddress(toBytes(input.recipientAddressHex));
	const mosaic = new models.UnresolvedMosaic();
	mosaic.mosaicId = new models.UnresolvedMosaicId(input.descriptor.mosaics[0].mosaicId);
	mosaic.amount = new models.Amount(input.descriptor.mosaics[0].amount);
	transaction.mosaics = [mosaic];
	return { payload: toHex(transaction.serialize()) };
};
globalThis.__bench = run;
