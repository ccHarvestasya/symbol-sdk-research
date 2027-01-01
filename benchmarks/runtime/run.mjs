// 実行時性能の計測。使い方は README.md を参照
// node run.mjs --env=E1 --part=N1 --session=1 [--blocks=15] [--pilot]
import { b2LoadTargets, b2Root, b2VerifyTargets, createRandom, bundleSizeRoot, loadTargets, opsTargets, requireDependency, rolldownTargets, root, shuffle, verifyTargets } from './lib/common.mjs';
import { expectedFor, loadCases, serializeInput } from './lib/data.mjs';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import zlib from 'node:zlib';

const { values: options } = parseArgs({
	options: {
		env: { type: 'string', default: 'E1' },
		part: { type: 'string' },
		session: { type: 'string', default: '1' },
		blocks: { type: 'string' },
		pilot: { type: 'boolean', default: false }
	}
});
const { env, part, session } = options;
const isAuto = 'E1' !== env;
const isB2 = part?.startsWith('b2-'); // STEP 5の試作を含む計測
const basePart = part?.replace(/^b2-/, '');
const [mode, condition] = {
	N1: ['load', 'N1'],
	N2: ['load', 'N2'],
	N3: ['load', 'N3'],
	N4: ['load', 'N4'],
	memory: ['memory', 'N1'],
	ops: ['ops', 'N1'],
	'ops-cpu4': ['ops', 'N2'],
	verify: ['verify', 'N1'],
	'verify-cpu4': ['verify', 'N2'],
	judge: ['judge', 'N1']
}[basePart] ?? [];
if (!mode || (isAuto && ('N1' !== condition || 'memory' === mode)))
	throw new Error(`計測仕様にない組み合わせ: ${env} ${part}`);

const targets = (isB2 ? { load: b2LoadTargets, memory: b2LoadTargets, verify: b2VerifyTargets, judge: b2VerifyTargets } : {
	load: 'N1' === condition && !isAuto ? [...loadTargets, ...rolldownTargets] : loadTargets,
	memory: loadTargets,
	ops: opsTargets,
	verify: verifyTargets,
	judge: verifyTargets
})[mode];
if (!targets)
	throw new Error(`計測仕様にない組み合わせ: ${env} ${part}`);

// 2回に分けるため、計測仕様の反復回数の半分ずつ
const blocks = Number(options.blocks ?? { N3: 5, memory: 5, judge: 1 }[basePart] ?? 15);
const judgeCases = 'judge' === mode ? await loadCases(process.env.SYMBOL_REPO, { hasMixedOrder: isB2 }) : undefined;

const rawDirectory = options.pilot ? path.join(root, 'dist/pilot') : path.join(root, isB2 ? 'results/b2/raw' : 'results/raw');
fs.mkdirSync(rawDirectory, { recursive: true });
const rawPath = path.join(rawDirectory, `${env}-${part}-${session}.jsonl`);
const records = fs.existsSync(rawPath) ? fs.readFileSync(rawPath, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
const completed = new Set(records.map(({ key }) => key));
const append = record => { fs.appendFileSync(rawPath, `${JSON.stringify(record)}\n`); };

const seed = crypto.createHash('sha256').update(`${env}/${part}/${session}`).digest().readInt32LE();
const random = createRandom(seed);
const jobs = Array.from({ length: blocks }, (_, block) => shuffle(targets, random).map((target, order) => {
	const key = `${block}/${target.id}`;
	const nonce = crypto.randomUUID().slice(0, 8);
	return { key, block, order, target: target.id, path: target.path, scenario: target.scenario, mode, nonce, url: `/b/${nonce}/${target.path}/` };
})).flat().filter(({ key }) => !completed.has(key));

const finish = (job, result) => {
	const scenario = job.scenario ?? path.basename(job.path);
	const { output, ...rest } = result;
	let status = 'ok';
	if (result.error)
		status = 'error';
	else if ('judge' === mode)
		rest.judgements = output;
	else if ('baseline' !== scenario && !isDeepStrictEqual(output, expectedFor(mode, scenario)))
		status = 'mismatch';

	append({ key: job.key, block: job.block, order: job.order, target: job.target, status, load1: os.loadavg()[0], ...rest });
	return status;
};

// 配信。圧縮は計測前に済ませる
const assets = new Map();
const contentTypes = { '.js': 'text/javascript', '.wasm': 'application/wasm' };
const loadAsset = (directory, relative) => {
	const name = path.join(directory, relative);
	if (!assets.has(name) && fs.existsSync(name))
		assets.set(name, zlib.gzipSync(fs.readFileSync(name), { level: 9 }));
	return assets.get(name);
};
const usesBundleSize = 'load' === mode || 'memory' === mode;
const distFor = name => path.join(name.startsWith('pure/') ? b2Root : usesBundleSize ? bundleSizeRoot : root, 'dist');
for (const target of targets) {
	const directory = path.join(distFor(target.path), target.path);
	fs.readdirSync(directory).filter(name => contentTypes[path.extname(name)]).forEach(name => loadAsset(distFor(target.path), path.join(target.path, name)));
}
const queue = [...jobs];
let current;
let hasWarmedUp = false;
let notifyDone;
const done = new Promise(resolve => { notifyDone = resolve; });
const server = http.createServer(async (request, response) => {
	const { pathname } = new URL(request.url, 'http://localhost');
	const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cache-Control': 'max-age=3600' };
	const send = (type, body, extra = {}) => { response.writeHead(200, { ...headers, 'content-type': type, 'content-length': Buffer.byteLength(body), ...extra }).end(body); };
	const noStore = { 'Cache-Control': 'no-store' };
	if (pathname.startsWith('/b/')) {
		const [, , , ...rest] = pathname.split('/');
		const name = path.normalize(rest.join('/'));
		const body = loadAsset(distFor(name), name);
		if (body && !rest.includes('..'))
			send(contentTypes[path.extname(pathname)], body, { 'content-encoding': 'gzip' });
		else
			response.writeHead(404).end();
	} else if ('/page.js' === pathname) {
		send('text/javascript', fs.readFileSync(path.join(root, 'lib/page.js')), noStore);
	} else if ('/blank' === pathname || '/auto' === pathname) {
		const start = '/auto' === pathname ? '<script>auto();</script>' : '';
		send('text/html', `<!doctype html><meta charset="utf-8"><title>SDKの計測中</title><link rel="icon" href="data:,"><script src="/page.js"></script>${start}`, noStore);
	} else if (pathname.startsWith('/input/')) {
		send('application/json', serializeInput(mode), noStore);
	} else if ('/job' === pathname) {
		if (!hasWarmedUp) {
			hasWarmedUp = true;
			send('application/json', JSON.stringify({ ...queue[0], key: 'warm-up', nonce: 'warm-up', url: queue[0].url.replace(queue[0].nonce, 'warm-up') }), noStore);
			return;
		}
		current = queue.shift();
		send('application/json', JSON.stringify(current ?? { done: true }), noStore);
		if (!current)
			notifyDone();
	} else if ('/result' === pathname && 'POST' === request.method) {
		const chunks = [];
		for await (const chunk of request)
			chunks.push(chunk);

		const { key, result } = JSON.parse(Buffer.concat(chunks));
		if (current?.key === key)
			finish(current, result);

		send('text/plain', 'ok', noStore);
	} else {
		response.writeHead(404).end();
	}
});
await new Promise(resolve => { server.listen(0, '127.0.0.1', resolve); });
// localhostだと、IPv6への接続を先に試して約0.3秒遅れることがあるため、アドレスで指定する
const origin = `http://127.0.0.1:${server.address().port}`;
const startedAt = Date.now();
const environment = { type: 'environment', env, part, session, seed, blocks, cpu: os.cpus()[0].model, logicalCpus: os.cpus().length, startedAt: new Date().toISOString(), loadAtStart: os.loadavg() };

const runChromium = async () => {
	const { chromium } = requireDependency('playwright-core');
	const launchOptions = {
		executablePath: process.env.CHROMIUM_PATH,
		args: 'memory' === mode ? ['--enable-blink-features=ForceEagerMeasureMemory'] : []
	};
	const measureOn = async (context, job) => {
		const page = await context.newPage();
		try {
			await page.goto(`${origin}/blank`);
			await page.evaluate(name => globalThis.prepare(name), mode);
			if ('N2' === condition || 'N3' === condition) {
				const session_ = await context.newCDPSession(page);
				await session_.send('Emulation.setCPUThrottlingRate', { rate: 4 });
				if ('N3' === condition) {
					await session_.send('Network.enable');
					await session_.send('Network.emulateNetworkConditions', {
						offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8
					});
				}
			}
			const timeout = new Promise((_, reject) => { setTimeout(() => reject(new Error('60秒でタイムアウト')), 60000).unref(); });
			return await Promise.race([page.evaluate(data => globalThis.measure(data), job), timeout]);
		} catch (error) {
			return { error: error.message.split('\n')[0] };
		} finally {
			await page.close();
		}
	};
	// 起動直後の1件目は遅くなるため、集計しないSDK未使用のページを先に流す
	const warmUp = async context => {
		const page = await context.newPage();
		await page.goto(`${origin}/blank`);
		await page.evaluate(() => import('data:text/javascript,export default 1').then(() => true));
		await page.close();
	};
	if ('N4' === condition) {
		for (const block of new Set(jobs.map(job => job.block))) {
			const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sdk-runtime-'));
			const context = await chromium.launchPersistentContext(profile, launchOptions);
			environment.browser = context.browser()?.version() ?? environment.browser;
			await warmUp(context);
			for (const job of jobs.filter(candidate => block === candidate.block)) {
				for (let i = 0; 3 > i; ++i)
					await measureOn(context, job);

				finish(job, await measureOn(context, job));
			}
			await context.close();
			fs.rmSync(profile, { recursive: true, force: true });
		}
		return;
	}
	const browser = await chromium.launch(launchOptions);
	environment.browser = browser.version();
	const warmUpContext = await browser.newContext();
	await warmUp(warmUpContext);
	await warmUpContext.close();
	for (const job of jobs) {
		const context = await browser.newContext();
		finish(job, await measureOn(context, job));
		await context.close();
	}
	await browser.close();
};

// WindowsのEdgeとFirefoxを、一時的なプロファイルで起動する。終了時は、そのプロファイルを使うプロセスだけを止める
const runWindows = async () => {
	const name = `sdk-runtime-${crypto.randomUUID().slice(0, 8)}`;
	const executable = { E2: process.env.EDGE_PATH, E3: process.env.FIREFOX_PATH }[env];
	const args = 'E2' === env
		? `('--user-data-dir="' + $d + '"'),'--no-first-run','--no-default-browser-check','--disable-sync','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--new-window'`
		: `'-no-remote','-profile',('"' + $d + '"')`;
	const powershell = script => new Promise(resolve => {
		const child = spawn('powershell.exe', ['-NoProfile', '-Command', script], { stdio: ['ignore', 'pipe', 'inherit'] });
		let output = '';
		child.stdout.on('data', data => { output += data; });
		child.on('close', () => resolve(output.trim()));
	});
	environment.browser = await powershell(`$d = Join-Path $env:TEMP '${name}'; New-Item -ItemType Directory $d | Out-Null; `
		+ `Start-Process '${executable}' -ArgumentList @(${args},'${origin}/auto'); (Get-Item '${executable}').VersionInfo.ProductVersion`);
	const limit = new Promise(resolve => { setTimeout(() => resolve('timeout'), 9 * 60000).unref(); });
	const noResponse = new Promise(resolve => { setTimeout(() => { if (!hasWarmedUp) resolve('no-response'); }, 30000).unref(); });
	const reason = await Promise.race([done, limit, noResponse]);
	if ('no-response' === reason)
		console.log('ブラウザから30秒以内に接続がなかった');
	if ('timeout' === reason)
		console.log('9分で打ち切り。同じコマンドで続きから再開できる');

	await powershell(`Get-CimInstance Win32_Process | Where-Object { $_.Name -in 'msedge.exe','firefox.exe' -and $_.CommandLine -like '*${name}*' } | `
		+ `ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 2; `
		+ `Remove-Item -Recurse -Force (Join-Path $env:TEMP '${name}') -ErrorAction SilentlyContinue`);
};

if (jobs.length)
	await (isAuto ? runWindows() : runChromium());

server.closeAllConnections();
server.close();
if (judgeCases)
	fs.writeFileSync(path.join(rawDirectory, 'judge-expected.json'), JSON.stringify({ groups: judgeCases.cases.map(({ group }) => group), expected: judgeCases.expected }));

const all = fs.existsSync(rawPath) ? fs.readFileSync(rawPath, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : [];
append({ ...environment, loadAtEnd: os.loadavg(), elapsedSeconds: Math.round((Date.now() - startedAt) / 1000) });
const trials = all.filter(({ target }) => target);
const failures = trials.filter(({ status }) => 'ok' !== status);
console.log(`${env} ${part} 第${session}回: ${trials.length - failures.length}/${trials.length} 成功、${Math.round((Date.now() - startedAt) / 1000)}秒、${environment.browser}`);
failures.slice(0, 5).forEach(failure => { console.log(JSON.stringify(failure).slice(0, 300)); });
