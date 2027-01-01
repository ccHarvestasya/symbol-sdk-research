// 生成物のサイズと内訳を集計し、results/に保存する
import { classify, packageOf } from './lib/classify.mjs';
import { bundlers, isApplicable, scenarios, variants } from './lib/scenarios.mjs';
import { TraceMap, decodedMappings } from '@jridgewell/trace-mapping';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';

const root = import.meta.dirname;
const gzip = promisify(zlib.gzip);
const brotli = promisify(zlib.brotliCompress);

// 圧縮結果は入力と設定だけで決まるため、内容のハッシュをキーにして再利用する
const cachePath = path.join(root, 'dist/.size-cache.json');
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};

const measure = async (bytes, mode = zlib.constants.BROTLI_MODE_TEXT) => {
	const key = `${process.version}:${mode}:${createHash('sha256').update(bytes).digest('hex')}`;
	cache[key] ??= await compress(bytes, mode);
	return cache[key];
};

const compress = async (bytes, mode) => {
	const [gz, br] = await Promise.all([
		gzip(bytes, { level: 9 }),
		brotli(bytes, { params: {
			[zlib.constants.BROTLI_PARAM_QUALITY]: 11,
			[zlib.constants.BROTLI_PARAM_MODE]: mode,
			[zlib.constants.BROTLI_PARAM_SIZE_HINT]: bytes.length
		} })
	]);
	return { raw: bytes.length, gzip: gz.length, brotli: br.length };
};

// 最小化後の各バイトを、直前のソースマップ区間の元ファイルに割り当てる
const attribute = (code, map) => {
	const bytesBySource = new Map();
	const add = (source, bytes) => { bytesBySource.set(source, (bytesBySource.get(source) ?? 0) + bytes); };
	const mappings = decodedMappings(map);
	code.split('\n').forEach((line, lineIndex, lines) => {
		const segments = mappings[lineIndex] ?? [];
		const lineBytes = text => Buffer.byteLength(text);
		add('', lineBytes(line.slice(0, segments[0]?.[0] ?? line.length)) + (lineIndex < lines.length - 1 ? 1 : 0));
		segments.forEach((segment, i) => {
			const text = line.slice(segment[0], segments[i + 1]?.[0] ?? line.length);
			add(1 === segment.length ? '' : map.sources[segment[1]] ?? '', lineBytes(text));
		});
	});
	return bytesBySource;
};

const sumBy = (bytesBySource, getKey) => {
	const totals = {};
	bytesBySource.forEach((bytes, source) => {
		const key = getKey(source);
		totals[key] = (totals[key] ?? 0) + bytes;
	});
	return Object.fromEntries(Object.entries(totals).sort(([, lhs], [, rhs]) => rhs - lhs));
};

const ids = bundlers.flatMap(bundler => variants.flatMap(variant => scenarios
	.filter(scenario => isApplicable(scenario, variant))
	.map(scenario => ({ bundler, variant, scenario: scenario.id }))));

const results = await Promise.all(ids.map(async item => {
	const dir = path.join(root, 'dist', item.bundler, item.variant, item.scenario);
	const files = fs.readdirSync(dir);
	const scripts = files.filter(name => name.endsWith('.js'));
	if (1 !== scripts.length)
		throw new Error(`JavaScriptファイルが1つではない: ${dir}`);

	const code = fs.readFileSync(path.join(dir, 'bundle.js'));
	const map = new TraceMap(fs.readFileSync(path.join(dir, 'bundle.js.map'), 'utf8'));
	const bytesBySource = attribute(code.toString(), map);
	const wasm = await Promise.all(files.filter(name => name.endsWith('.wasm') && code.includes(name))
		.map(name => measure(fs.readFileSync(path.join(dir, name)), zlib.constants.BROTLI_MODE_GENERIC)));
	const total = [...bytesBySource.values()].reduce((lhs, rhs) => lhs + rhs, 0);
	if (total !== code.length)
		throw new Error(`内訳の合計が一致しない: ${dir} ${total} ${code.length}`);

	return {
		...item,
		js: await measure(code),
		wasm,
		groups: sumBy(bytesBySource, classify),
		packages: sumBy(bytesBySource, source => packageOf(source) ?? '(entry/runtime)')
	};
}));

const officialDir = path.join(root, 'node_modules/symbol-sdk/dist');
const wasmName = fs.readdirSync(officialDir).find(name => name.endsWith('.wasm'));
const officialBundle = {
	js: await measure(fs.readFileSync(path.join(officialDir, 'bundle.web.js'))),
	wasm: await measure(fs.readFileSync(path.join(officialDir, wasmName)), zlib.constants.BROTLI_MODE_GENERIC)
};

fs.writeFileSync(cachePath, JSON.stringify(cache));
fs.mkdirSync(path.join(root, 'results'), { recursive: true });
fs.writeFileSync(path.join(root, 'results/sizes.json'), `${JSON.stringify({ node: process.version, officialBundle, results }, undefined, '\t')}\n`);

const kib = bytes => (bytes / 1024).toFixed(1);
const labelOf = id => scenarios.find(scenario => id === scenario.id).label;
const lines = ['# バンドルサイズの計測結果（自動生成）', '', '`report.mjs` の出力。単位はKiB（1,024バイト）。WASMの列は圧縮前 / gzip / Brotli。', ''];
bundlers.forEach(bundler => variants.forEach(variant => {
	lines.push(`## ${bundler} / ${variant}`, '', '| シナリオ | 内容 | JS | gzip | Brotli | WASM |', '| --- | --- | ---: | ---: | ---: | ---: |');
	results.filter(result => bundler === result.bundler && variant === result.variant).forEach(({ scenario, js, wasm }) => {
		const wasmText = wasm.length ? wasm.map(file => `${kib(file.raw)} / ${kib(file.gzip)} / ${kib(file.brotli)}`).join('、') : 'なし';
		lines.push(`| ${scenario} | ${labelOf(scenario)} | ${kib(js.raw)} | ${kib(js.gzip)} | ${kib(js.brotli)} | ${wasmText} |`);
	});
	lines.push('');
}));
const groupNames = [...new Set(results.flatMap(({ groups }) => Object.keys(groups)))].sort();
['webpack'].forEach(bundler => variants.forEach(variant => {
	const targets = results.filter(result => bundler === result.bundler && variant === result.variant && 'baseline' !== result.scenario);
	lines.push(`## 内訳: ${bundler} / ${variant}（圧縮前）`, '', `| シナリオ | ${groupNames.join(' | ')} |`, `| --- |${' ---: |'.repeat(groupNames.length)}`);
	targets.forEach(({ scenario, groups }) => { lines.push(`| ${scenario} | ${groupNames.map(name => kib(groups[name] ?? 0)).join(' | ')} |`); });
	lines.push('');
}));
fs.writeFileSync(path.join(root, 'results/sizes.md'), lines.join('\n'));
console.log(lines.join('\n'));
console.log('公式dist', JSON.stringify(officialBundle));
