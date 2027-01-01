// ブラウザ側の計測処理。E1ではPlaywrightから呼び、E2とE3では /auto のページが自分で繰り返す
{
	const toBytes = hex => Uint8Array.from(hex.match(/../g) ?? [], pair => parseInt(pair, 16));
	const now = () => performance.now();
	const revive = text => JSON.parse(text, (_, value) => (value?.$bigint ? BigInt(value.$bigint) : value));
	const wait = milliseconds => new Promise(resolve => { setTimeout(resolve, milliseconds); });

	const fetchedTime = prefix => {
		// 取得の区間の和集合。並行した取得を二重に数えない
		const ranges = performance.getEntriesByType('resource').filter(({ name }) => name.includes(prefix))
			.map(({ startTime, responseEnd }) => [startTime, responseEnd]).sort((lhs, rhs) => lhs[0] - rhs[0]);
		let total = 0;
		let end = 0;
		for (const [from, to] of ranges) {
			total += Math.max(0, to - Math.max(from, end));
			end = Math.max(end, to);
		}
		return { fetched: total, requests: ranges.length };
	};
	const importTimed = async job => {
		const start = now();
		await import(`${job.url}bundle.js`);
		const load = now() - start;
		return { load, ...fetchedTime(job.url) };
	};
	// 1回の標本が50ミリ秒以上になる回数を求める。ウォームアップは合計1秒以上
	const sampleSync = task => {
		const warmupStart = now();
		let count = 0;
		while (1000 > now() - warmupStart) {
			task();
			++count;
		}
		const estimated = (now() - warmupStart) / count;
		let iterations = Math.max(1, Math.ceil(60 / estimated));
		for (;;) {
			const start = now();
			for (let i = 0; i < iterations; ++i)
				task();

			const elapsed = now() - start;
			if (50 <= elapsed)
				return { perCall: elapsed / iterations, iterations };

			iterations = Math.ceil(iterations * 60 / Math.max(elapsed, 1));
		}
	};
	const sampleAsync = async task => {
		const warmupStart = now();
		let count = 0;
		while (1000 > now() - warmupStart) {
			await task();
			++count;
		}
		let iterations = Math.max(1, Math.ceil(60 / ((now() - warmupStart) / count)));
		for (;;) {
			const start = now();
			for (let i = 0; i < iterations; ++i)
				await task();

			const elapsed = now() - start;
			if (50 <= elapsed)
				return { perCall: elapsed / iterations, iterations };

			iterations = Math.ceil(iterations * 60 / Math.max(elapsed, 1));
		}
	};

	const modes = {
		load: async (job, input) => {
			const result = await importTimed(job);
			const start = now();
			const output = await globalThis.__bench(input);
			return { ...result, first: now() - start, output };
		},
		memory: async (job, input) => {
			const memories = new Set();
			const collect = instance => {
				Object.values(instance.exports).filter(value => value instanceof WebAssembly.Memory).forEach(memory => memories.add(memory));
			};
			for (const name of ['instantiate', 'instantiateStreaming']) {
				const original = WebAssembly[name];
				WebAssembly[name] = async (...args) => {
					const result = await original.apply(WebAssembly, args);
					collect(result.instance ?? result);
					return result;
				};
			}
			const wasmBytes = () => [...memories].reduce((sum, memory) => sum + memory.buffer.byteLength, 0);
			const before = (await performance.measureUserAgentSpecificMemory()).bytes;
			await import(`${job.url}bundle.js`);
			const loaded = (await performance.measureUserAgentSpecificMemory()).bytes;
			const wasmLoaded = wasmBytes();
			const output = await globalThis.__bench(input);
			const executed = (await performance.measureUserAgentSpecificMemory()).bytes;
			return { before, loaded, executed, wasmLoaded, wasmExecuted: wasmBytes(), output };
		},
		ops: async (job, input) => {
			await import(`${job.url}bundle.js`);
			const { tasks, check } = globalThis.__ops(input);
			const output = check();
			return { tasks: Object.fromEntries(Object.entries(tasks).map(([name, task]) => [name, sampleSync(task)])), output };
		},
		verify: async (job, { verification }) => {
			await import(`${job.url}bundle.js`);
			const [publicKey, message, signature] = ['publicKey', 'message', 'signature'].map(name => toBytes(verification[name]));
			const isAsync = ['S3', 'S4'].includes(job.target);
			const verifyOnce = () => globalThis.__verify(publicKey, message, signature);
			const verifyMany = isAsync
				? async () => {
					for (let i = 0; 100 > i; ++i)
						await verifyOnce();
				}
				: () => {
					for (let i = 0; 100 > i; ++i)
						verifyOnce();
				};
			const start = now();
			const output = await verifyOnce();
			const first = now() - start;
			const secondStart = now();
			await verifyMany();
			const first100 = now() - secondStart;
			const single = isAsync ? await sampleAsync(verifyOnce) : sampleSync(verifyOnce);
			const hundred = isAsync ? await sampleAsync(verifyMany) : sampleSync(verifyMany);
			return { first, first100, single, hundred, output };
		},
		judge: async (job, { cases }) => {
			await import(`${job.url}bundle.js`);
			const output = [];
			for (const { publicKey, message, signature } of cases) {
				try {
					output.push(await globalThis.__verify(toBytes(publicKey), toBytes(message), toBytes(signature)));
				} catch (error) {
					output.push(`例外: ${error.name}`);
				}
			}
			return { output };
		}
	};
	let cachedInput;
	globalThis.prepare = async mode => { cachedInput = revive(await (await fetch(`/input/${mode}`)).text()); };
	globalThis.measure = async job => {
		if (!cachedInput)
			await globalThis.prepare(job.mode);

		return modes[job.mode](job, cachedInput);
	};
	globalThis.auto = async () => {
		const job = await (await fetch('/job')).json();
		if (job.done) {
			document.title = '計測終了';
			return;
		}
		let result;
		try {
			await globalThis.prepare(job.mode);
			await wait(50);
			result = await Promise.race([globalThis.measure(job), wait(60000).then(() => { throw new Error('60秒でタイムアウト'); })]);
		} catch (error) {
			result = { error: String(error) };
		}
		result.isolated = crossOriginIsolated;
		result.visibility = document.visibilityState;
		await fetch('/result', { method: 'POST', body: JSON.stringify({ key: job.key, result }) });
		location.replace(`/auto?${job.nonce}`);
	};
}
