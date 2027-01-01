import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

// wasm-bindgenの「bundler」形式（.wasmをESMとして直接importする形）は、esbuildとrolldownが
// 標準では扱えないため、別ファイルとして出力して読み込むコードへ変換する。
// 読み込み方式はwebpackのasyncWebAssemblyに近い（top-level await、fetch、別ファイル）。
export const wasmLoaderCode = (wasmPath, outDir) => {
	const bytes = fs.readFileSync(wasmPath);
	const fileName = `${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.wasm`;
	fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(path.join(outDir, fileName), bytes);

	const module = new WebAssembly.Module(bytes);
	const importModules = [...new Set(WebAssembly.Module.imports(module).map(({ module: name }) => name))];
	const exportNames = WebAssembly.Module.exports(module).map(({ name }) => name);
	return [
		...importModules.map((name, i) => `import * as import${i} from ${JSON.stringify(name)};`),
		`const { instance } = await WebAssembly.instantiateStreaming(fetch(new URL(${JSON.stringify(fileName)}, import.meta.url)), {`,
		...importModules.map((name, i) => `${JSON.stringify(name)}: import${i},`),
		'});',
		...exportNames.map((name, i) => `const export${i} = instance.exports[${JSON.stringify(name)}];`),
		`export { ${exportNames.map((name, i) => `export${i} as ${name}`).join(', ')} };`
	].join('\n');
};
