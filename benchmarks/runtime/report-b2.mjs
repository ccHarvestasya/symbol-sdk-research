// STEP 5の試作（B2案）を含む計測（results/b2/raw/）を集計し、results/b2/summary.md を作る
import { b2LoadTargets, b2VerifyTargets, createRandom, root } from './lib/common.mjs';
import fs from 'node:fs';
import path from 'node:path';

const directory = path.join(root, 'results/b2');
const environments = [];
const trials = [];
for (const name of fs.readdirSync(path.join(directory, 'raw')).filter(file => file.endsWith('.jsonl')).sort()) {
	const [, env, part, session] = name.match(/^(E\d)-b2-(\w+)-(\d+)\.jsonl$/);
	for (const line of fs.readFileSync(path.join(directory, 'raw', name), 'utf8').trim().split('\n')) {
		const record = JSON.parse(line);
		(('environment' === record.type) ? environments : trials).push({ ...record, env, part, session });
	}
}
const failures = trials.filter(({ status }) => 'ok' !== status);

const quantile = (values, q) => {
	const sorted = [...values].sort((lhs, rhs) => lhs - rhs);
	const position = (sorted.length - 1) * q;
	const low = Math.floor(position);
	return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (position - low);
};
const median = values => quantile(values, 0.5);
const format = (value, digits = 1) => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const range = (values, digits) => `${format(median(values), digits)}（${format(quantile(values, 0.25), digits)}〜${format(quantile(values, 0.75), digits)}）`;
const select = (env, part, target, pick) => trials
	.filter(trial => env === trial.env && part === trial.part && target === trial.target && 'ok' === trial.status).map(pick);
// 中央値の差の、ブートストラップ法による95%信頼区間。判断の基準は計測仕様の10章と同じ
const random = createRandom(20270101);
const resample = values => median(values.map(() => values[Math.floor(random() * values.length)]));
const compare = (base, other) => {
	const differences = Array.from({ length: 10000 }, () => resample(other) - resample(base));
	const value = median(other) - median(base);
	const [low, high] = [quantile(differences, 0.025), quantile(differences, 0.975)];
	const isDifferent = (0 < low || 0 > high) && 0.1 * Math.max(median(base), median(other)) <= Math.abs(value);
	return [format(value), `${format(low)}〜${format(high)}`, isDifferent ? 'あり' : 'なし'];
};

const md = ['# B2案の試作を含む計測結果（自動生成）', '', '`node report-b2.mjs` が生データから作る。考察は [計測結果](../../../../docs/benchmark-results.md) の8章を参照。', ''];
const table = (header, rows) => { md.push(`| ${header.join(' | ')} |`, `|${header.map((_, i) => (0 === i ? ' --- ' : ' ---: ')).join('|')}|`, ...rows.map(row => `| ${row.join(' | ')} |`), ''); };

md.push('## 環境', '');
table(['環境・項目', '回', 'ブラウザ', '反復', '秒', '負荷（開始→終了）'], environments.map(item => [
	`${item.env} ${item.part}`, item.session, item.browser, item.blocks, item.elapsedSeconds, `${item.loadAtStart[0].toFixed(2)}→${item.loadAtEnd[0].toFixed(2)}`
]));
md.push(`失敗した計測: ${failures.length} / ${trials.length}件`, '');

const unstable = [];
const checkSessions = (env, part, target, name, pick) => {
	const medians = [...new Set(trials.map(({ session }) => session))]
		.map(session => select(env, part, target, trial => (session === trial.session ? pick(trial) : undefined)).filter(value => undefined !== value))
		.filter(values => values.length).map(median);
	const spread = (Math.max(...medians) - Math.min(...medians)) / Math.max(...medians);
	if (0.1 < spread)
		unstable.push([`${env} ${part} ${target} ${name}`, medians.map(value => format(value, 3)).join('、'), `${format(spread * 100)}%`]);
};
for (const [env, part] of [['E1', 'N1'], ['E1', 'N3'], ['E2', 'N1'], ['E3', 'N1']]) {
	const ids = b2LoadTargets.map(({ id }) => id).filter(id => select(env, part, id, () => 1).length);
	if (!ids.length)
		continue;

	md.push(`## 読み込みと初期化: ${env} ${part}`, '', '単位はミリ秒。中央値（四分位範囲）。', '');
	table(['対象', 'n', 'M1 読み込み', 'M1 最小〜最大', 'M3 初回の処理'], ids.map(id => {
		const load = select(env, part, id, trial => trial.load);
		checkSessions(env, part, id, 'M1', trial => trial.load);
		return [id, load.length, range(load), `${format(Math.min(...load))}〜${format(Math.max(...load))}`, range(select(env, part, id, trial => trial.first))];
	}));
	table(['M1の比較', '差', '95%信頼区間', '差の有無'], [['P2-D', 'B2-core'], ['P2-E', 'B2-core'], ['B2-core', 'B2-full'], ['P2-D', 'B2-full'], ['P2-A', 'B2-full']]
		.map(([base, other]) => [`${base} → ${other}`, ...compare(select(env, part, base, trial => trial.load), select(env, part, other, trial => trial.load))]));
}

const memory = (id, metric) => select('E1', 'memory', id, trial => trial[metric]);
if (memory('P0', 'loaded').length) {
	md.push('## メモリ使用量（E1）', '', 'P0の中央値との差（MiB）。WASMのメモリは別に示す。', '');
	table(['対象', 'n', '読み込み後', '処理の実行後', 'WASMのメモリ'], b2LoadTargets.slice(1).map(({ id }) => {
		const differences = metric => memory(id, metric).map(value => (value - median(memory('P0', metric))) / 1048576);
		return [id, memory(id, 'loaded').length, range(differences('loaded'), 2), range(differences('executed'), 2), format(median(memory(id, 'wasmExecuted')) / 1048576, 2)];
	}));
}

md.push('## 署名検証', '', 'ミリ秒。中央値（四分位範囲）。S1は公式（WASM）、S2は派生版、S3はWeb Cryptoだけ、S4は試作（公開鍵の検査とWeb Crypto）。', '');
table(['環境・対象', 'n', '初回の1件', '続く100件', '繰り返し時の1件', '繰り返し時の100件'], ['E1', 'E2', 'E3'].flatMap(env => b2VerifyTargets
	.filter(({ id }) => select(env, 'verify', id, () => 1).length)
	.map(({ id }) => {
		checkSessions(env, 'verify', id, '1件', trial => trial.single.perCall);
		return [`${env} ${id}`, select(env, 'verify', id, () => 1).length, ...[trial => trial.first, trial => trial.first100, trial => trial.single.perCall, trial => trial.hundred.perCall]
			.map(pick => range(select(env, 'verify', id, pick), 3))];
	})));

const { groups, expected } = JSON.parse(fs.readFileSync(path.join(directory, 'raw/judge-expected.json')));
const columns = trials.filter(({ part, judgements }) => 'judge' === part && judgements)
	.sort((lhs, rhs) => `${lhs.env}${lhs.target}${lhs.session}`.localeCompare(`${rhs.env}${rhs.target}${rhs.session}`));
// 回によって判定が変わらないことを確かめ、1回目だけを表に載せる
const isSame = columns.every(column => columns.filter(other => column.env === other.env && column.target === other.target)
	.every(other => JSON.stringify(other.judgements) === JSON.stringify(column.judgements)));
md.push('## 署名検証の判定', '', `公式SDK（Node.js）の判定と異なる件数。括弧内は異なる判定の内容。回による違い: ${isSame ? 'なし' : 'あり'}`, '');
const first = columns.filter(({ session }) => '1' === session);
table(['入力', '件数', '公式の判定', ...first.map(({ env, target }) => `${env} ${target}`)], [...new Set(groups)].map(name => {
	const indexes = groups.map((group, i) => (name === group ? i : -1)).filter(i => 0 <= i);
	return [name, indexes.length, [...new Set(indexes.map(i => expected[i]))].join('、'), ...first.map(({ judgements }) => {
		const different = indexes.filter(i => judgements[i] !== expected[i]);
		return different.length ? `${different.length}（${[...new Set(different.map(i => judgements[i]))].join('、')}）` : '0';
	})];
}));
md.push('## 回ごとの再現', '', `中央値の差が10%を超えた指標（M1と、署名検証の1件）: ${unstable.length}件`, '');
if (unstable.length)
	table(['指標', '回ごとの中央値', '差'], unstable);

fs.writeFileSync(path.join(directory, 'summary.md'), `${md.join('\n').trimEnd()}\n`);
console.log(`試行 ${trials.length}件、失敗 ${failures.length}件、再現しなかった指標 ${unstable.length}件`);
