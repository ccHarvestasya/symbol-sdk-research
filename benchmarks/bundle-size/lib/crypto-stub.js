// variant「no-crypto」用。呼び出されたら失敗する
export default new Proxy({}, {
	get: (_, name) => { throw new Error(`crypto.${String(name)} は利用できません`); }
});
