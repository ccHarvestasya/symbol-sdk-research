// 利用するアプリケーションに必要な、バンドラーの設定の例を兼ねる。
// published: 設定なし / pure: SDKのソースに副作用がないと伝える（B2案の前提）
import { createRequire } from 'node:module';
import path from 'node:path';

const root = import.meta.dirname;
const requireDependency = createRequire(path.join(root, '../../benchmarks/bundle-size/package.json'));
const webpack = requireDependency('webpack');
const wasm = requireDependency.resolve('symbol-crypto-wasm-web/symbol_crypto_wasm.js');
const sdkSource = path.join(root, 'node_modules/symbol-sdk/src') + path.sep;

const build = (variant, name) => new Promise((resolve, reject) => {
	webpack({
		mode: 'production',
		target: 'web',
		context: root,
		entry: { bundle: path.join(root, 'entries', `${name}.js`) },
		output: { path: path.join(root, 'dist', variant, name), filename: '[name].js', module: true, library: { type: 'module' }, clean: true },
		devtool: 'source-map',
		performance: { hints: false },
		module: { rules: 'pure' === variant ? [{ include: filePath => filePath.startsWith(sdkSource), sideEffects: false }] : [] },
		plugins: [
			new webpack.ProvidePlugin({
				process: 'process/browser.js', Buffer: ['buffer', 'Buffer']
			}),
			new webpack.NormalModuleReplacementPlugin(/symbol-crypto-wasm-node/, wasm)
		],
		resolve: {
			// Node.js互換のパッケージは、計測と版をそろえるためbundle-sizeのものを使う
			modules: ['node_modules', path.join(root, '../../benchmarks/bundle-size/node_modules')],
			fallback: {
				crypto: requireDependency.resolve('crypto-browserify'),
				stream: requireDependency.resolve('stream-browserify'),
				path: requireDependency.resolve('path-browserify'),
				vm: false
			}
		},
		experiments: { asyncWebAssembly: true, outputModule: true }
	}, (error, stats) => (error || stats.hasErrors() ? reject(error ?? new Error(stats.toString({ all: false, errors: true }))) : resolve()));
});
await Promise.all(['published', 'pure'].flatMap(variant => ['core', 'full'].map(name => build(variant, name))));
console.log('成功 4件');
