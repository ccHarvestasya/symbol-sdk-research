import { PublicKey, Signature } from '@nemnesia/symbol-sdk';
import { Verifier } from '@nemnesia/symbol-sdk/symbol';

globalThis.__verify = (publicKey, message, signature) => new Verifier(new PublicKey(publicKey)).verify(message, new Signature(signature));
