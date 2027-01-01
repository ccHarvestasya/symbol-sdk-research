// 試作の全機能を残したバンドル。計測する処理は core.js と同じ
import './core.js';
import * as sdk from '../src/index.js';

globalThis.__sdk = sdk;
globalThis.__verify = sdk.verifySignature;
