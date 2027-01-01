// 生成した全バンドルをChromiumで実行し、Node.jsで実行したSDKの結果と比較する。
// ブラウザーの場所は環境変数CHROMIUM_PATHで指定する。
import { expected, input } from './lib/input.mjs';
import { bundlers, isApplicable, scenarios, variants } from './lib/scenarios.mjs';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const distRoot = path.join(import.meta.dirname, 'dist');
const contentTypes = { '.js': 'text/javascript', '.wasm': 'application/wasm' };

const server = http.createServer((request, response) => {
	const { pathname } = new URL(request.url, 'http://localhost');
	const filePath = path.join(distRoot, path.normalize(pathname));
	if (pathname.endsWith('/')) {
		response.setHeader('content-type', 'text/html');
		response.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">');
	} else if (!filePath.startsWith(distRoot) || !fs.existsSync(filePath)) {
		response.writeHead(404).end();
	} else {
		response.setHeader('content-type', contentTypes[path.extname(filePath)] ?? 'application/octet-stream');
		fs.createReadStream(filePath).pipe(response);
	}
});
await new Promise(resolve => { server.listen(0, '127.0.0.1', resolve); });
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const ids = bundlers.flatMap(bundler => variants.flatMap(variant => scenarios
	.filter(scenario => isApplicable(scenario, variant))
	.map(scenario => ({ id: `${bundler}/${variant}/${scenario.id}`, scenario: scenario.id }))));

const results = [];
const queue = [...ids];
const worker = async () => {
	for (let item = queue.shift(); item; item = queue.shift()) {
		const page = await browser.newPage();
		const requests = [];
		page.on('request', request => { requests.push(path.basename(new URL(request.url()).pathname)); });
		let result;
		try {
			await page.goto(`${origin}/${item.id}/`);
			const actual = await page.evaluate(async benchInput => {
				await import('./bundle.js');
				return globalThis.__bench(benchInput);
			}, input);
			const isMatch = 'baseline' === item.scenario ? 0 < actual.echo : isDeepStrictEqual(actual, expected[item.scenario]);
			result = { ...item, status: isMatch ? 'ok' : 'mismatch', actual: isMatch ? undefined : actual };
		} catch (error) {
			result = { ...item, status: 'error', error: error.message.split('\n').slice(0, 3).join(' ') };
		}
		results.push({ ...result, loaded: requests.filter(name => name.endsWith('.js') || name.endsWith('.wasm')) });
		await page.close();
	}
};
await Promise.all(Array.from({ length: 4 }, worker));
const browserVersion = browser.version();
await browser.close();
server.close();

results.sort((lhs, rhs) => lhs.id.localeCompare(rhs.id));
fs.mkdirSync(path.join(import.meta.dirname, 'results'), { recursive: true });
fs.writeFileSync(path.join(import.meta.dirname, 'results/verify.json'), `${JSON.stringify({ browserVersion, results }, undefined, '\t')}\n`);
results.filter(({ status }) => 'ok' !== status).forEach(result => { console.log(JSON.stringify(result).slice(0, 500)); });
console.log(`Chromium ${browserVersion}: 一致 ${results.filter(({ status }) => 'ok' === status).length} / ${results.length}`);
process.exitCode = results.some(({ status }) => 'ok' !== status) ? 1 : 0;
