// 使い方: CHROMIUM_PATH=<Chromiumの場所> node browser.mjs
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = import.meta.dirname;
const bundle = (await build({ entryPoints: [path.join(root, 'browser-entry.mjs')], bundle: true, format: 'esm', platform: 'browser', write: false })).outputFiles[0].text;
const server = http.createServer((request, response) => {
	const isScript = '/bundle.js' === request.url;
	response.setHeader('Content-Type', isScript ? 'text/javascript' : 'text/html; charset=utf-8');
	response.end(isScript ? bundle : '<!doctype html><script type="module" src="/bundle.js"></script>');
});
await new Promise(resolve => { server.listen(0, '127.0.0.1', resolve); });
const { port } = server.address();

// 2つ目のホスト名は127.0.0.1へ解決させ、HTTPSではない通常のサイトを再現する
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--host-resolver-rules=MAP insecure.test 127.0.0.1'] });
const results = { ブラウザ: browser.version() };
for (const host of ['localhost', 'insecure.test']) {
	const page = await browser.newPage();
	await page.goto(`http://${host}:${port}/`);
	await page.waitForFunction(() => globalThis.__check);
	results[host] = await page.evaluate(
		input => globalThis.__check(input).catch(error => ({ isSecureContext: globalThis.isSecureContext, 暗号化で例外: `${error.name}: ${error.message}` })),
		{ keyA: 'EDB671EB741BD676969D8A035271D1EE5E75DF33278083D877F23615EB839FEC', keyB: '0000000000000000000000000000000000000000000000000000000000000001' }
	);
}
await browser.close();
server.close();

const output = JSON.stringify(results, undefined, '\t');
fs.mkdirSync(path.join(root, 'results'), { recursive: true });
fs.writeFileSync(path.join(root, 'results/browser.json'), `${output}\n`);
console.log(output);
