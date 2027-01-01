// 公式READMEのwebpack設定（ProvidePlugin）と同じ置き換えを、esbuildとrolldownで行う
export { Buffer } from 'buffer';
export { default as process } from 'process/browser.js';
