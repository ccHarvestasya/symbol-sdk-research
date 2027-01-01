#!/usr/bin/env bash
# 1回分の計測を順に実行する。使い方: ./run-session.sh 1
# 必要な環境変数: CHROMIUM_PATH、SYMBOL_REPO、EDGE_PATH、FIREFOX_PATH（EdgeとFirefoxはWindowsのパス）
set -u
cd "$(dirname "$0")"
session=$1
for part in judge N1 N2 N3 N4 memory ops ops-cpu4 verify verify-cpu4; do
	node run.mjs --env=E1 --part="$part" --session="$session"
done
for env in E2 E3; do
	for part in judge N1 ops verify; do
		node run.mjs --env="$env" --part="$part" --session="$session"
	done
done
