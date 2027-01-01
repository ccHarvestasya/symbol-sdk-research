import { bundlers, isApplicable, scenarios, variants } from './lib/scenarios.mjs';
import { wasmLoaderCode } from './lib/wasm-plugin.mjs';
import esbuild from 'esbuild';
import { rolldown } from 'rolldown';
import webpack from 'webpack';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = import.meta.dirname;
const require = createRequire(import.meta.url);
const sdkSource = path.join(root, 'node_modules/symbol-sdk/src');
const forkSource = path.join(root, 'node_modules/@nemnesia/symbol-sdk/src');
const wasmEntry = path.join(root, 'node_modules/symbol-crypto-wasm-web/symbol_crypto_wasm.js');
const shim = path.join(root, 'lib/shim.js');
const cryptoStub = path.join(root, 'lib/crypto-stub.js');
const distRoot = path.join(root, 'dist');

const aliasesFor = variant => ({
	crypto: 'no-crypto' === variant ? cryptoStub : require.resolve('crypto-browserify'),
	stream: require.resolve('stream-browserify'),
	path: require.resolve('path-browserify')
});
const isSdkFile = filePath => [sdkSource, forkSource].some(source => filePath.startsWith(`${source}${path.sep}`));

const buildWebpack = (entry, outDir, variant) => new Promise((resolve, reject) => {
	const aliases = aliasesFor(variant);
	webpack({
		mode: 'production',
		target: 'web',
		devtool: 'source-map',
		context: root,
		entry: { bundle: entry },
		output: { path: outDir, filename: '[name].js', module: true, library: { type: 'module' } },
		performance: { hints: false },
		module: {
			rules: 'published' === variant ? [] : [{ include: isSdkFile, sideEffects: false }]
		},
		plugins: [
			new webpack.ProvidePlugin({ process: 'process/browser.js', Buffer: ['buffer', 'Buffer'] }),
			new webpack.NormalModuleReplacementPlugin(/symbol-crypto-wasm-node/, wasmEntry)
		],
		resolve: {
			extensions: ['.js'],
			alias: { 'sdk-internal': sdkSource },
			fallback: { ...aliases, vm: false }
		},
		experiments: { asyncWebAssembly: true, outputModule: true }
	}, (error, stats) => {
		if (error || stats.hasErrors())
			reject(error ?? new Error(stats.toString({ all: false, errors: true })));
		else
			resolve(stats.toJson({ all: false, warnings: true }).warnings.map(({ message }) => message));
	});
});

const buildEsbuild = async (entry, outDir, variant) => {
	const aliases = aliasesFor(variant);
	const plugin = {
		name: 'sdk-environment',
		setup: build => {
			build.onResolve({ filter: /^symbol-crypto-wasm-node$/ }, () => ({ path: wasmEntry }));
			build.onResolve({ filter: /^vm$/ }, () => ({ path: 'vm', namespace: 'empty' }));
			build.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: '' }));
			build.onLoad({ filter: /\.wasm$/ }, args => ({
				contents: wasmLoaderCode(args.path, outDir), loader: 'js', resolveDir: path.dirname(args.path)
			}));
			build.onResolve({ filter: /.*/ }, async args => {
				if (args.pluginData?.skip || 'entry-point' === args.kind)
					return undefined;

				const result = await build.resolve(args.path, {
					importer: args.importer, resolveDir: args.resolveDir, kind: args.kind, pluginData: { skip: true }
				});

				// injectしたBufferとprocessは、参照がなければ除去できるようにする（他のバンドラーと条件をそろえる）
				const isUnusedShim = shim === args.importer;
				const isPureSdkFile = 'published' !== variant && isSdkFile(result.path);
				return !result.errors.length && (isUnusedShim || isPureSdkFile) ? { path: result.path, sideEffects: false } : undefined;
			});
		}
	};
	const result = await esbuild.build({
		entryPoints: { bundle: entry },
		outdir: outDir,
		bundle: true,
		minify: true,
		format: 'esm',
		platform: 'browser',
		target: 'es2022',
		sourcemap: 'linked',
		legalComments: 'none',
		inject: [shim],
		define: { global: 'globalThis' },
		alias: { ...aliases, 'sdk-internal': sdkSource },
		plugins: [plugin],
		logLevel: 'silent'
	});
	return result.warnings.map(({ text }) => text);
};

const buildRolldown = async (entry, outDir, variant) => {
	const warnings = [];
	const bundle = await rolldown({
		input: { bundle: entry },
		platform: 'browser',
		resolve: {
			alias: { ...aliasesFor(variant), 'sdk-internal': sdkSource, 'symbol-crypto-wasm-node': wasmEntry }
		},
		transform: {
			target: 'es2022',
			define: { global: 'globalThis' },
			inject: { Buffer: ['buffer', 'Buffer'], process: 'process/browser.js' }
		},
		// SDK以外には既定の判定を残す（関数でtrueを返すと、除去できるモジュールまで残ってしまう）
		treeshake: 'published' === variant ? true : { moduleSideEffects: [{ test: /[\\/]symbol-sdk[\\/]src[\\/]/, sideEffects: false }] },
		onwarn: warning => { warnings.push(warning.message); },
		plugins: [{
			name: 'sdk-environment',
			resolveId: source => ('vm' === source ? '\0empty' : undefined),
			load: id => {
				if ('\0empty' === id)
					return 'export default {};';

				return id.endsWith('.wasm') ? { code: wasmLoaderCode(id, outDir), moduleType: 'js' } : undefined;
			}
		}]
	});
	await bundle.write({ dir: outDir, entryFileNames: '[name].js', format: 'esm', minify: true, sourcemap: true });
	await bundle.close();
	return warnings;
};

const builders = { webpack: buildWebpack, esbuild: buildEsbuild, rolldown: buildRolldown };

// 使い方: node build.mjs [IDの部分一致]
// IDは「バンドラー/variant/シナリオ」。バンドラーとvariantの組ごとに子プロセスへ分け、4並列で実行する
const shardOption = process.argv.find(argument => argument.startsWith('--shard='))?.slice('--shard='.length);
const filter = process.argv.slice(2).find(argument => !argument.startsWith('--'));
if (!shardOption) {
	// 時間のかかるwebpackから始めて、全体の待ち時間を減らす（bundlersの並び順）
	const shards = bundlers.flatMap(bundler => variants.map(variant => `${bundler}/${variant}`));
	let hasFailure = false;
	const worker = async () => {
		for (let shard = shards.shift(); shard; shard = shards.shift()) {
			const args = [import.meta.filename, `--shard=${shard}`, ...(filter ? [filter] : [])];
			const code = await new Promise(resolve => { spawn(process.execPath, args, { stdio: 'inherit' }).on('close', resolve); });
			hasFailure ||= 0 !== code;
		}
	};
	await Promise.all(Array.from({ length: 4 }, worker));
	process.exit(hasFailure ? 1 : 0);
}

const [bundler, variant] = shardOption.split('/');
const log = [];
for (const scenario of scenarios.filter(candidate => isApplicable(candidate, variant))) {
	const id = `${bundler}/${variant}/${scenario.id}`;
	if (filter && !id.includes(filter))
		continue;

	const outDir = path.join(distRoot, id);
	fs.rmSync(outDir, { recursive: true, force: true });
	try {
		const warnings = await builders[bundler](path.join(root, 'entries', `${scenario.id}.js`), outDir, variant);
		log.push({ id, status: 'ok', warnings: [...new Set(warnings)] });
	} catch (error) {
		log.push({ id, status: 'failed', error: error.message });
	}
}

log.filter(({ status, warnings }) => 'ok' !== status || warnings.length).forEach(entry => { console.log(JSON.stringify(entry).slice(0, 800)); });
console.log(`${shardOption}: 成功 ${log.filter(({ status }) => 'ok' === status).length} / ${log.length}`);
if (!log.length)
	process.exit(0);

fs.writeFileSync(path.join(distRoot, `build-log-${bundler}-${variant}.json`), JSON.stringify(log, undefined, '\t'));
process.exitCode = log.some(({ status }) => 'ok' !== status) ? 1 : 0;
