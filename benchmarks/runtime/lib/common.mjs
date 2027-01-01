import { createRequire } from 'node:module';
import path from 'node:path';

export const root = path.join(import.meta.dirname, '..');
export const bundleSizeRoot = path.join(root, '../bundle-size');
// 依存の版をサイズの計測とそろえるため、bundle-sizeのnode_modulesを使う
export const requireDependency = createRequire(path.join(bundleSizeRoot, 'package.json'));

// 計測仕様 2.2 の18件と、3章のrolldownでの確認2件
export const loadTargets = [
	{ id: 'P0', pattern: 'P0', config: '-', path: 'webpack/published/baseline' },
	...[['P1', 'symbol-all'], ['P2', 'facade'], ['P3', 'models'], ['P4', 'address-id'], ['P5', 'facade-sign']].flatMap(([pattern, name]) => [
		{ id: `${pattern}-A`, pattern, config: 'A', path: `webpack/published/pub-${name}` },
		{ id: `${pattern}-B`, pattern, config: 'B', path: `webpack/assume-pure/pub-${name}` },
		{ id: `${pattern}-D`, pattern, config: 'D', path: `webpack/published/fork-${name}` }
	]),
	{ id: 'P2-C', pattern: 'P2', config: 'C', path: 'webpack/no-crypto/pub-facade' },
	{ id: 'P2-E', pattern: 'P2', config: 'E', path: 'webpack/published/int-tx-hash' }
];
export const rolldownTargets = [
	{ id: 'P2-A-rolldown', pattern: 'P2', config: 'A', path: 'rolldown/published/pub-facade' },
	{ id: 'P2-D-rolldown', pattern: 'P2', config: 'D', path: 'rolldown/published/fork-facade' }
];
export const opsTargets = [{ id: 'ops-A', path: 'ops-official' }, { id: 'ops-D', path: 'ops-fork' }];
export const verifyTargets = [
	{ id: 'S1', path: 'verify-official' }, { id: 'S2', path: 'verify-fork' }, { id: 'S3', path: 'verify-webcrypto' }
];

// STEP 5の試作（prototypes/b2）。既存の対象と同じ回に計測して比べる
export const b2Root = path.join(root, '../../prototypes/b2');
export const b2LoadTargets = [
	...loadTargets.filter(({ id }) => ['P0', 'P2-A', 'P2-D', 'P2-E'].includes(id)),
	{ id: 'B2-core', path: 'pure/core', scenario: 'pub-facade' }, { id: 'B2-full', path: 'pure/full', scenario: 'pub-facade' }
];
export const b2VerifyTargets = [...verifyTargets, { id: 'S4', path: 'pure/full' }];

// 再現できる乱数（mulberry32）
export const createRandom = seed => () => {
	seed = (seed + 0x6D2B79F5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const shuffle = (items, random) => {
	const result = [...items];
	for (let i = result.length - 1; 0 < i; --i) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
};
