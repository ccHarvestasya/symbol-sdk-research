// 処理時間と署名検証の計測に使うバンドルを作る。設定はbundle-sizeのwebpack・publishedと同じ
import { bundleSizeRoot, requireDependency, root } from './lib/common.mjs';
import fs from 'node:fs';
import path from 'node:path';

const webpack = requireDependency('webpack');
const modules = path.join(bundleSizeRoot, 'node_modules');
const build = name => new Promise((resolve, reject) => {
	webpack({
		mode: 'production',
		target: 'web',
		context: bundleSizeRoot,
		entry: { bundle: path.join(root, 'entries', `${name}.js`) },
		output: { path: path.join(root, 'dist', name), filename: '[name].js', module: true, library: { type: 'module' }, clean: true },
		performance: { hints: false },
		plugins: [
			new webpack.ProvidePlugin({ process: 'process/browser.js', Buffer: ['buffer', 'Buffer'] }),
			new webpack.NormalModuleReplacementPlugin(/symbol-crypto-wasm-node/, path.join(modules, 'symbol-crypto-wasm-web/symbol_crypto_wasm.js'))
		],
		resolve: {
			extensions: ['.js'],
			modules: ['node_modules', modules],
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
const names = fs.readdirSync(path.join(root, 'entries')).map(name => path.basename(name, '.js'));
await Promise.all(names.map(build));
console.log(`成功 ${names.length}件: ${names.join('、')}`);
