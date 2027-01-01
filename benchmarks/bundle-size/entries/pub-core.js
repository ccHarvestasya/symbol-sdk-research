import { PublicKey, utils } from 'symbol-sdk';

const run = input => ({ publicKey: utils.uint8ToHex(new PublicKey(input.publicKey).bytes) });
globalThis.__bench = run;
