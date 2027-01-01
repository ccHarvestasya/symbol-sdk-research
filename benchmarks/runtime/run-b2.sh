#!/usr/bin/env bash
# STEP 5の試作（B2案）を含む計測を、1回分順に実行する。使い方: ./run-b2.sh 1
# 環境変数は run-session.sh と同じ。先に prototypes/b2 と、このディレクトリのバンドルを作る
set -u
cd "$(dirname "$0")"
session=$1
for part in b2-judge b2-N1 b2-N3 b2-memory; do
	node run.mjs --env=E1 --part="$part" --session="$session"
done
node run.mjs --env=E1 --part=b2-verify --blocks=5 --session="$session"
for env in E2 E3; do
	node run.mjs --env="$env" --part=b2-judge --session="$session"
	node run.mjs --env="$env" --part=b2-N1 --session="$session"
	node run.mjs --env="$env" --part=b2-verify --blocks=5 --session="$session"
done
