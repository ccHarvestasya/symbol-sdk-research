// results/raw/ の生データを集計し、results/summary.json と results/summary.md を作る
import { createRandom, loadTargets, root } from './lib/common.mjs';
import fs from 'node:fs';
import path from 'node:path';

const rawDirectory = path.join(root, 'results/raw');
const BOOTSTRAP = 10000;
const random = createRandom(20270101);

const quantile = (sorted, q) => {
	const position = (sorted.length - 1) * q;
	const low = Math.floor(position);
	return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (position - low);
};
const sort = values => [...values].sort((lhs, rhs) => lhs - rhs);
const median = values => quantile(sort(values), 0.5);
const describe = values => {
	const sorted = sort(values);
	return { n: sorted.length, median: quantile(sorted, 0.5), q1: quantile(sorted, 0.25), q3: quantile(sorted, 0.75), min: sorted[0], max: sorted.at(-1) };
};
// 中央値の組から計算した量の、ブートストラップ法による95%信頼区間
const bootstrap = (groups, compute) => {
	const results = [];
	for (let i = 0; BOOTSTRAP > i; ++i)
		results.push(compute(groups.map(group => median(group.map(() => group[Math.floor(random() * group.length)])))));

	const sorted = sort(results);
	return { value: compute(groups.map(median)), low: quantile(sorted, 0.025), high: quantile(sorted, 0.975) };
};
const compare = (base, other) => {
	const difference = bootstrap([base, other], ([lhs, rhs]) => rhs - lhs);
	const larger = Math.max(median(base), median(other));
	const isDifferent = (0 < difference.low || 0 > difference.high) && 0.1 * larger <= Math.abs(difference.value);
	return { ...difference, ratio: median(other) / median(base), isDifferent };
};

const environments = [];
const trials = [];
for (const name of fs.readdirSync(rawDirectory).filter(file => file.endsWith('.jsonl')).sort()) {
	const [env, ...rest] = path.basename(name, '.jsonl').split('-');
	const session = rest.pop();
	for (const line of fs.readFileSync(path.join(rawDirectory, name), 'utf8').trim().split('\n')) {
		const record = JSON.parse(line);
		if ('environment' === record.type)
			environments.push(record);
		else
			trials.push({ env, part: rest.join('-'), session, ...record });
	}
}

// 指標を { env, part, target, metric } ごとにまとめる
const series = new Map();
const add = (trial, metric, value) => {
	const key = [trial.env, trial.part, trial.target, metric].join('|');
	if (!series.has(key))
		series.set(key, []);

	series.get(key).push({ session: trial.session, value });
};
const failures = trials.filter(({ status }) => 'ok' !== status);
for (const trial of trials.filter(({ status }) => 'ok' === status)) {
	if (undefined !== trial.load) {
		add(trial, 'M1', trial.load);
		add(trial, 'M2', trial.load - trial.fetched);
		add(trial, 'M3', trial.first);
	}
	if (trial.tasks)
		Object.entries(trial.tasks).forEach(([name, { perCall }]) => add(trial, name, perCall));
	if (trial.single) {
		add(trial, 'first', trial.first);
		add(trial, 'first100', trial.first100);
		add(trial, 'single', trial.single.perCall);
		add(trial, 'hundred', trial.hundred.perCall);
	}
	if (undefined !== trial.loaded) {
		add(trial, 'loaded', trial.loaded);
		add(trial, 'executed', trial.executed);
		add(trial, 'wasm', trial.wasmExecuted);
	}
}
const valuesOf = (env, part, target, metric) => (series.get([env, part, target, metric].join('|')) ?? []).map(({ value }) => value);

// 再現の確認: 回ごとの中央値の差が10%以内か
const reproduction = [...series].map(([key, entries]) => {
	const medians = Object.fromEntries([...new Set(entries.map(({ session }) => session))].sort()
		.map(session => [session, median(entries.filter(entry => session === entry.session).map(({ value }) => value))]));
	const list = Object.values(medians);
	const spread = Math.max(...list) ? (Math.max(...list) - Math.min(...list)) / Math.max(...list) : 0;
	return { key, medians, spread, isReproduced: 0.1 >= spread };
});

const summary = { environments, failures: failures.map(({ env, part, session, key, status, error }) => ({ env, part, session, key, status, error })), reproduction, stats: {}, comparisons: {}, breakdown: {} };
for (const [key, entries] of series)
	summary.stats[key] = describe(entries.map(({ value }) => value));

const format = (value, digits = 1) => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const md = ['# 実行時性能の計測結果（自動生成）', '', '`node report.mjs` が生データから作る。考察は [計測結果](../../../docs/benchmark-results.md) を参照。', ''];
const table = (header, rows) => { md.push(`| ${header.join(' | ')} |`, `|${header.map((_, i) => (0 === i ? ' --- ' : ' ---: ')).join('|')}|`, ...rows.map(row => `| ${row.join(' | ')} |`), ''); };
const range = ({ median: value, q1, q3 }, digits) => `${format(value, digits)}（${format(q1, digits)}〜${format(q3, digits)}）`;

md.push('## 環境', '');
table(['環境・項目', '回', 'ブラウザ', '反復', '秒', '負荷（開始→終了）'], environments.map(item => [
	`${item.env} ${item.part}`, item.session, item.browser, item.blocks, item.elapsedSeconds, `${item.loadAtStart[0].toFixed(2)}→${item.loadAtEnd[0].toFixed(2)}`
]));
md.push(`失敗した計測: ${failures.length} / ${trials.length}件`, '');

const ids = [...new Set(trials.filter(({ load }) => undefined !== load).map(({ target }) => target))].sort();
for (const [env, part] of [['E1', 'N1'], ['E1', 'N2'], ['E1', 'N3'], ['E1', 'N4'], ['E2', 'N1'], ['E3', 'N1']]) {
	const present = ids.filter(id => valuesOf(env, part, id, 'M1').length);
	if (!present.length)
		continue;

	md.push(`## 読み込みと初期化: ${env} ${part}`, '', '単位はミリ秒。中央値（四分位範囲）。', '');
	table(['対象', 'n', 'M1 読み込み', 'M1 最小〜最大', 'M2 取得以外', 'M3 初回の処理'], present.map(id => {
		const [m1, m2, m3] = ['M1', 'M2', 'M3'].map(metric => summary.stats[[env, part, id, metric].join('|')]);
		return [id, m1.n, range(m1), `${format(m1.min)}〜${format(m1.max)}`, range(m2), range(m3)];
	}));
	const pairs = ['P1', 'P2', 'P3', 'P4', 'P5'].flatMap(pattern => ['B', 'D'].map(config => [`${pattern}-A`, `${pattern}-${config}`]));
	if (present.includes('P2-A-rolldown'))
		pairs.push(['P2-A', 'P2-A-rolldown'], ['P2-D', 'P2-D-rolldown'], ['P2-A-rolldown', 'P2-D-rolldown']);

	const rows = pairs.map(([base, other]) => {
		const result = compare(valuesOf(env, part, base, 'M1'), valuesOf(env, part, other, 'M1'));
		summary.comparisons[`${env}|${part}|${base}→${other}|M1`] = result;
		return [`${base} → ${other}`, format(result.value), `${format(result.low)}〜${format(result.high)}`, `${format(result.ratio * 100)}%`, result.isDifferent ? 'あり' : 'なし'];
	});
	table(['M1の比較', '差', '95%信頼区間', '比率', '差の有無'], rows);

	for (const metric of ['M1', 'M2']) {
		const groups = ['P2-A', 'P2-B', 'P2-C', 'P2-E', 'P0'].map(id => valuesOf(env, part, id, metric));
		const parts = {
			a: ([A, B]) => A - B, b: ([, B, C]) => B - C, c: ([, , C, E]) => C - E, d: ([, , , E, P0]) => E - P0
		};
		const total = ([A, , , , P0]) => A - P0;
		const shares = Object.fromEntries(Object.entries(parts).map(([name, compute]) => [name, {
			difference: bootstrap(groups, compute), share: bootstrap(groups, values => compute(values) / total(values))
		}]));
		const combined = {
			'b＋c（H1）': bootstrap(groups, values => (parts.b(values) + parts.c(values)) / total(values)),
			'a＋d（H2）': bootstrap(groups, values => (parts.a(values) + parts.d(values)) / total(values)),
			'a＋b＋c（aも暗号処理に数えた場合）': bootstrap(groups, values => (parts.a(values) + parts.b(values) + parts.c(values)) / total(values))
		};
		summary.breakdown[`${env}|${part}|${metric}`] = { total: bootstrap(groups, total), parts: shares, combined };
		const percent = ({ value, low, high }) => `${format(value * 100)}%（${format(low * 100)}〜${format(high * 100)}%）`;
		table([`${metric}の内訳（P2）`, '差', '95%信頼区間', '全体に占める割合'], [
			...Object.entries(shares).map(([name, { difference, share }]) => [name, format(difference.value), `${format(difference.low)}〜${format(difference.high)}`, percent(share)]),
			...Object.entries(combined).map(([name, share]) => [name, '', '', percent(share)])
		]);
	}
}

const simpleTable = (title, note, parts, targets, metrics, digits) => {
	md.push(`## ${title}`, '', note, '');
	table(['条件・対象', 'n', ...metrics.map(([, label]) => label)], parts.flatMap(([env, part]) => targets
		.filter(target => valuesOf(env, part, target, metrics[0][0]).length)
		.map(target => [`${env} ${part} ${target}`, valuesOf(env, part, target, metrics[0][0]).length,
			...metrics.map(([metric]) => range(summary.stats[[env, part, target, metric].join('|')], digits))])));
};
simpleTable(
	'繰り返し時の処理時間（M4）', '1回あたりのミリ秒。中央値（四分位範囲）。ops-Aは公式、ops-Dは派生版。',
	[['E1', 'ops'], ['E1', 'ops-cpu4'], ['E2', 'ops'], ['E3', 'ops']], ['ops-A', 'ops-D'],
	[['T1', 'T1 送金1件'], ['T2', 'T2 アグリゲート100件'], ['T3', 'T3 復元とハッシュ']], 3
);
const verifyParts = [['E1', 'verify'], ['E1', 'verify-cpu4'], ['E2', 'verify'], ['E3', 'verify']];
simpleTable(
	'署名検証（M5）', 'ミリ秒。中央値（四分位範囲）。S1は公式（WASM）、S2は派生版（JavaScript）、S3はWeb Crypto。',
	verifyParts, ['S1', 'S2', 'S3'],
	[['first', '初回の1件'], ['first100', '続く100件'], ['single', '繰り返し時の1件'], ['hundred', '繰り返し時の100件']], 3
);
const extra = [];
for (const [env, part] of [...verifyParts, ['E1', 'ops'], ['E1', 'ops-cpu4'], ['E2', 'ops'], ['E3', 'ops']]) {
	const isVerify = part.startsWith('verify');
	for (const [base, other] of isVerify ? [['S1', 'S2'], ['S1', 'S3']] : [['ops-A', 'ops-D']]) {
		for (const metric of isVerify ? ['first', 'single', 'hundred'] : ['T1', 'T2', 'T3']) {
			const [lhs, rhs] = [valuesOf(env, part, base, metric), valuesOf(env, part, other, metric)];
			if (!lhs.length || !rhs.length)
				continue;

			const result = compare(lhs, rhs);
			summary.comparisons[`${env}|${part}|${base}→${other}|${metric}`] = result;
			extra.push([`${env} ${part} ${metric}: ${base} → ${other}`, format(result.value, 3), `${format(result.low, 3)}〜${format(result.high, 3)}`, `${format(result.ratio * 100)}%`, result.isDifferent ? 'あり' : 'なし']);
		}
	}
}
md.push('## 処理時間と署名検証の比較', '');
table(['比較', '差', '95%信頼区間', '比率', '差の有無'], extra);

const memoryIds = loadTargets.map(({ id }) => id).filter(id => valuesOf('E1', 'memory', id, 'loaded').length).sort();
if (memoryIds.length) {
	const base = Object.fromEntries(['loaded', 'executed'].map(metric => [metric, median(valuesOf('E1', 'memory', 'P0', metric))]));
	md.push('## メモリ使用量（M6、E1）', '', 'P0の中央値との差（MiB）。WASMのメモリはブラウザの計測値に含まれないため、別に示す。', '');
	table(['対象', 'n', '読み込み後', '処理の実行後', 'WASMのメモリ'], memoryIds.map(id => {
		const mebibytes = metric => describe(valuesOf('E1', 'memory', id, metric).map(value => (value - base[metric]) / 1048576));
		return [id, valuesOf('E1', 'memory', id, 'loaded').length, range(mebibytes('loaded'), 2), range(mebibytes('executed'), 2), format(median(valuesOf('E1', 'memory', id, 'wasm')) / 1048576, 2)];
	}));
}

const expectedPath = path.join(rawDirectory, 'judge-expected.json');
if (fs.existsSync(expectedPath)) {
	const { groups, expected } = JSON.parse(fs.readFileSync(expectedPath));
	const names = [...new Set(groups)];
	md.push('## 署名検証の判定', '', '公式SDK（Node.js）の判定と異なる件数。括弧内は異なる判定の内容。', '');
	const columns = trials.filter(({ part, session, judgements }) => 'judge' === part && '1' === session && judgements)
		.sort((lhs, rhs) => `${lhs.env}${lhs.target}`.localeCompare(`${rhs.env}${rhs.target}`));
	table(['入力', '件数', '公式の判定', ...columns.map(({ env, target }) => `${env} ${target}`)], names.map(name => {
		const indexes = groups.map((group, i) => (name === group ? i : -1)).filter(i => 0 <= i);
		return [name, indexes.length, [...new Set(indexes.map(i => expected[i]))].join('、'), ...columns.map(({ judgements }) => {
			const different = indexes.filter(i => judgements[i] !== expected[i]);
			const counts = {};
			different.forEach(i => { counts[judgements[i]] = (counts[judgements[i]] ?? 0) + 1; });
			return different.length ? `${different.length}（${Object.entries(counts).map(([value, count]) => `${value} ${count}`).join('、')}）` : '0';
		})];
	}));
}

const unstable = reproduction.filter(({ isReproduced }) => !isReproduced);
md.push('## 回ごとの再現', '', `中央値の差が10%を超えた指標: ${unstable.length} / ${reproduction.length}件`, '');
if (unstable.length)
	table(['指標', '回ごとの中央値', '差'], unstable.map(({ key, medians, spread }) => [key.replaceAll('|', ' '), Object.values(medians).map(value => format(value, 3)).join('、'), `${format(spread * 100)}%`]));

fs.writeFileSync(path.join(root, 'results/summary.json'), `${JSON.stringify(summary, undefined, '\t')}\n`);
fs.writeFileSync(path.join(root, 'results/summary.md'), `${md.join('\n').trimEnd()}\n`);
console.log(`試行 ${trials.length}件、失敗 ${failures.length}件、再現しなかった指標 ${unstable.length} / ${reproduction.length}件`);
