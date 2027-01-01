import { PublicKey, Signature } from 'symbol-sdk';
import { Verifier } from 'symbol-sdk/symbol';

globalThis.__verify = (publicKey, message, signature) => new Verifier(new PublicKey(publicKey)).verify(message, new Signature(signature));
