import { PublicKey, utils } from '@nemnesia/symbol-sdk';

const run = input => ({ publicKey: utils.uint8ToHex(new PublicKey(input.publicKey).bytes) });
globalThis.__bench = run;
