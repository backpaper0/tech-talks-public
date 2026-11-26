---
marp: true
title: mise で開発環境構築を簡単にしよう ～ツール管理だけじゃない、Tasks / Bootstrap / Secrets のご紹介～
date: 2026-11-27
event: 社内勉強会
paginate: true
---

<!-- _paginate: false -->

# mise で開発環境構築を簡単にしよう

～ツール管理だけじゃない、Tasks / Bootstrap / Secrets のご紹介～

---

# 導入

---

## 新メンバーの 1 日目

今日、チームに新メンバーが来た

- 渡したのはリポジトリの URL だけ
- 手順書もセットアップスクリプトもない
- それでも、その日のうちに `mise run dev` で API を動かしてほしい

この発表では、その 1 日を `mise.toml` 1 つで乗り切る

```text
clone → trust → install → run → bootstrap → secrets
```

---

## 題材プロジェクト: 会議室予約 API

Node.js + PostgreSQL の API。`GET /rooms` で会議室の一覧を返す

| `mise run dev` までに要るもの | 章 |
|---|---|
| Node と開発用のタスク（lint・単体テスト） | Tasks |
| DB を動かす Rootless Docker | Bootstrap |
| チームで共有している DB のパスワード | Secrets |

---

## なぜ mise か

**ツール・環境変数・タスク・マシンの準備を 1 ファイルで**

| やりたいこと | `mise.toml` のセクション |
|---|---|
| ツールのバージョンをそろえる | `[tools]` |
| 環境変数を宣言する | `[env]` |
| ビルドなどのタスクを共有する | `[tasks]` |
| マシンの準備（パッケージ・サービス） | `[bootstrap]` |

---

## 前提条件

**人が手作業で済ませておくこと**

- WSL2 に Ubuntu 26.04 を入れてある
- systemd が有効になっている
- mise 本体がインストール済み（次のスライド）

**`mise bootstrap` を実行するときの条件**

- 自分のユーザーで sudo が使え、自分の端末で直接打つ（sudo のパスワードと gpg のパスフレーズを聞かれる）
- `wsl` で通常どおりログインしたセッションである（`sudo -iu` などで切り替えたセッションではない）

---

## 手元で試すには

題材プロジェクトは公開リポジトリに置いてある

```sh
git clone https://github.com/backpaper0/tech-talks-public.git
cd tech-talks-public/mise/meeting-room-api
```

- スライドの `git clone`（`example` の URL）は、チームのリポジトリを clone する場面
- 手元で試すときは、上の 2 行に読み替える

---

## mise 本体の導入

インストーラーを実行する。`~/.bashrc` に `mise activate` の行も追加される

```sh
curl -fsSL https://mise.run/bash | sh
```

端末を開き直すと、mise が使えるようになる

```console
$ mise --version
2026.11.8 linux-x64 (2026-11-13)
```

---

# mise の基本

---

## `mise trust`

clone して `cd` したら、最初にやること

```sh
git clone https://github.com/example/meeting-room-api.git
cd meeting-room-api
```

```console
$ mise trust
mise trusted /home/you/meeting-room-api
```

- `mise.toml` はコマンドや環境変数を実行・設定できる
- 中身を確かめてから、明示的に信頼する

---

## `[tools]`

`mise.toml` に、使うツールとバージョンを書く

```toml
[tools]
node = "24.22.3"               # Tasks 章: API を動かす
"aqua:biomejs/biome" = "2.6.8" # Tasks 章: lint（GitHub のリリースから入る）
watchexec = "2.8.0"            # Tasks 章: mise watch に要る
fnox = "1.48.0"                # Secrets 章: DB のパスワードを渡す
```

- `latest` や `24` とも書けるが、ここではすべて固定する（手元と CI でそろえるため）
- `aqua:` を付ければ GitHub のリリースからも入る

---

## `mise install`

`[tools]` に書いたツールをまとめてインストールする

```console
$ mise install
mise by @jdx – installing 4 tools
mise node@24.22.3 v24.22.3
mise node@24.22.3 11.19.1
mise ✓ node@24.22.3              2.1s  node-v24.22.3-linux-arm64.tar.gz
mise ✓ watchexec@2.8.0           3.1s  watchexec-2.8.0-aarch64-unknown-linux-gnu.tar.xz
mise ✓ fnox@1.48.0               9.0s  skills/fnox/SKILL.md
mise ✓ aqua:biomejs/biome@2.6.8  16.0s  biome-linux-arm64
mise ████████████████ 4/4 · installed 4 tools in 16.2s
```

- 4 つを並列に入れ、終わった順に ✓ が付く（途中の進捗バーの行は省いた）
- ツールはユーザーのディレクトリに入る（sudo は要らない）

---

## `mise activate`

シェルで有効にしておくと、ディレクトリに入るだけでツールが切り替わる

```console
$ cd /home/you
$ node --version
mise ERROR No version is set for shim: node. …
$ biome --version
mise ERROR No version is set for shim: biome. …
$ cd meeting-room-api
$ node --version
v24.22.3
$ biome --version
Version: 2.6.8
```

- 外では使えず、`meeting-room-api` の中でだけ `[tools]` のバージョンになる（`…` は続く案内と 2 行のエラー）
- 有効にするのは「mise 本体の導入」で `~/.bashrc` に書いた 1 行

---

# Tasks

---

## `[tasks]` と `mise run`

`mise.toml` にタスクを追記する

```toml
[tasks.lint]
description = "lint する"
run = "biome check"
```

```console
$ mise run lint
[lint] $ biome check
Checked 5 files in 2ms. No fixes applied.
```

---

## ツールと環境変数が自動でそろう

`mise run` でタスクを実行すると

- `[tools]` のバージョンの `node` や `biome` が PATH に入る
- `[env]` の環境変数が設定される
- `mise activate` していないシェルや CI からでも、同じツールで動く
- 新メンバーは node も biome も個別に入れなくてよい

---

## `depends` で並列実行

```toml
[tasks.check]
depends = ["lint", "test"]
```

`lint` と `test` が並列に動く（初回は `test` の前に `deps` の `npm ci` も走る）

```console
$ mise run check
[lint] $ biome check
[deps] $ npm ci
[lint] Checked 5 files in 2ms. No fixes applied.
[lint] Finished in 7.4ms
[deps] …（npm ci の出力を省略）
[deps] Finished in 363.8ms
[test] $ node --test
[test] ✔ GET /rooms は会議室の一覧を JSON で返す (11.841437ms)
[test] …（テストの集計を省略）
Finished in 467.7ms
```

---

## `sources` / `outputs` で差分スキップ

```toml
[tasks.build]
depends = ["deps"]
sources = ["src/**/*.ts", "tsconfig.json"]
outputs = ["dist/**/*.js"]
run = "npx tsc"
```

- `dev` は `.ts` をそのまま動かし、`build` は本番用の JavaScript を作る
- 2 回目は、入力が変わっていなければスキップされる

```console
$ mise run build
[deps] sources up-to-date, skipping
[build] sources up-to-date, skipping
Finished in 821µs
```

---

## `mise watch`

ファイルを保存するたびにタスクを実行し直す（watchexec を使う）

```toml
[tasks.test]
sources = ["src/**/*.ts", "test/**/*.ts"]
```

何を監視するかは `sources` で決まる。`src/app.ts` を保存すると:

```console
$ mise watch test
…（起動時の 1 回目を省略）
[Running: /home/you/.local/bin/mise run test]
[deps] sources up-to-date, skipping
[test] $ node --test
✔ GET /rooms は会議室の一覧を JSON で返す (13.142702ms)
…（テストの集計を省略）
[Command was successful]
```

---

## Tasks の全体像

```text
check +-> lint
      +-> test --> deps (npm ci)
build -----------> deps (npm ci)
```

- `mise run check` 1 つで、lint と単体テストがそろう
- `deps` は `package-lock.json` が変わったときだけ走る。`npm ci` を知らなくても始められる
- `build` は `tsc` の出力がそろっていればスキップされる

---

## 到達点

```text
clone → trust → install → [run] → bootstrap → secrets
```

lint と単体テストは通った。でも API を動かすには DB が要る

→ DB を動かす Docker をそろえる

---

# Bootstrap

---

## 手順書・スクリプト・`mise bootstrap`

| やり方 | 書くもの | 2 回目に流すと |
|---|---|---|
| 手順書 | 人が打つコマンドの列 | 人が読んで飛ばす |
| セットアップスクリプト | 上から実行する手続き | 自分でガードを書かないと壊れる |
| `mise bootstrap` | **マシンのあるべき状態** | 差分だけを変更する |

`mise.toml` に「このマシンはこうあるべき」と宣言して、`mise bootstrap` でそろえる

---

## apt リポジトリとパッケージを宣言する

<style scoped>pre { font-size: 0.7em; margin: 0.2em 0; } p { margin: 0.4em 0; } ul { font-size: 0.85em; }</style>

題材プロジェクトの `mise.toml` から、Docker の行だけを抜き出して載せる

```toml
# Docker 公式の apt リポジトリ
[bootstrap.apt.sources.docker]
uris = "https://download.docker.com/linux/ubuntu"
components = "stable"
key = "https://download.docker.com/linux/ubuntu/gpg"
fingerprint = "9DC8 5822 9FC7 DD38 854A E2D8 8D81 803C 0EBF CD88"

[bootstrap.packages]
"apt:docker-ce" = "latest"
"apt:docker-ce-cli" = "latest"
"apt:docker-ce-rootless-extras" = "latest"
"apt:uidmap" = "latest"
"apt:docker-compose-plugin" = "latest"
"apt:docker-buildx-plugin" = "latest"
```

- apply（`mise bootstrap` が宣言をマシンに反映する処理）は未インストールのものを入れるだけで、アップグレードはしない。既存のマシンに流しても安全
- `mise bootstrap --dry-run` で、何が起きるかを先に確かめられる

---

## サービスの状態も宣言する

```toml
# rootful の Docker デーモンは止めて、自動起動もしない
[bootstrap.services.docker]
state = "stopped"
enabled = false

[bootstrap.services."docker.socket"]
state = "stopped"
enabled = false
```

- 使いたいのは Rootless Docker。root で動くデーモンは止めておく
- services は packages の後に処理される。入れてから止める、の順が宣言だけで成り立つ

---

<style scoped>
pre { font-size: 0.6em; }
ul { font-size: 0.75em; }
</style>

## 宣言で書けない手続きは bootstrap タスクへ（1/2）

```toml
# 宣言では書けない手続き。毎回実行されるので、すべてガードを付ける
[tasks.bootstrap]
hide = true
depends = ["bootstrap:docker", "bootstrap:secrets"]

[tasks."bootstrap:docker"]
hide = true
run = '''
#!/usr/bin/env bash
set -euo pipefail
user="$(id -un)"

# ① subuid / subgid が無ければ追加
if ! grep -q "^$user:" /etc/subuid; then
  sudo usermod --add-subuids 100000-165535 "$user"
fi
# （/etc/subgid も同様）
```

- `mise bootstrap` は最後に `bootstrap` タスクを実行する。Tasks 章の `depends` がここでも使える（`bootstrap:secrets` は Secrets 章で。`description` の行は省略）
- `hide = true`: `mise run` で実行するタスクではないので、`mise tasks` の一覧に出さない
- **ガード** `if ! grep -q "^$user:" /etc/subuid`: すでに登録があれば何もしない（通常はある）

---

<style scoped>
pre { font-size: 0.7em; }
ul { font-size: 0.8em; }
</style>

## 宣言で書けない手続きは bootstrap タスクへ（2/2）

```bash
# ② linger を有効化（ログアウト後も rootless dockerd を動かす）
if ! loginctl show-user "$user" --property=Linger | grep -q "Linger=yes"; then
  sudo loginctl enable-linger "$user"
fi

# ③ 残っている rootful のソケットを削除
if [ -S /var/run/docker.sock ]; then
  sudo rm -f /var/run/docker.sock
fi

# ④ rootless の docker.service が動いていなければセットアップ
if ! systemctl --user is-active --quiet docker.service; then
  dockerd-rootless-setuptool.sh install
fi
'''
```

- **ガード（`if` の行）が肝**: bootstrap タスクは毎回実行されるので、済んでいれば何もしない
  - ② **`Linger=yes`**・③ **ソケットなし**・④ **`docker.service` が稼働中** なら、何もしない

---

<style scoped>pre { font-size: 0.55em; }</style>

## 実行結果: `mise bootstrap`

```text
$ cd meeting-room-api
$ mise trust
mise trusted /home/you/meeting-room-api
$ mise bootstrap              # sudo のパスワードを聞かれる
mise bootstrap: system packages
mise $ sudo install -m 0644 /dev/stdin /etc/apt/sources.list.d/mise-docker.sources
mise apt: added source docker (https://download.docker.com/linux/ubuntu)
mise $ sudo env DEBIAN_FRONTEND=noninteractive apt-get update
mise apt: installing 6 package(s)
mise bootstrap: system services
mise services: docker stopped, disabled
mise services: docker.socket stopped, disabled
mise bootstrap: tools
mise by @jdx – installing 4 tools
mise ⇢ node@24.22.3              0ms · already installed
mise ⇢ aqua:biomejs/biome@2.6.8  0ms · already installed
mise ⇢ watchexec@2.8.0           0ms · already installed
mise ⇢ fnox@1.48.0               0ms · already installed
mise ████████████████ 4/4 · installed 0 tools · 4 already installed in 1ms
mise all tools are installed
mise bootstrap: running `bootstrap` task
[bootstrap:docker] $ user="$(id -un)"
[INFO] Installed docker.service successfully.
[INFO] Using CLI context "rootless"
…（gpg 鍵の生成と pass init。Secrets 章で）
```

---

## Rootless Docker ができた

```text
$ docker info
 Context:    rootless
 Security Options:
  seccomp
  rootless
$ docker run --rm hello-world
Hello from Docker!
```

`DOCKER_HOST` は書かない。setuptool が作る CLI コンテキスト `rootless` で足りる

---

<style scoped>pre { font-size: 0.55em; } ul { font-size: 0.85em; }</style>

## 冪等性: 2 回目は何も起きない

```text
$ mise bootstrap
mise bootstrap: system packages
mise apt: 8 package(s) already installed
mise bootstrap: system services
mise services: already converged
mise bootstrap: tools
mise by @jdx – installing 4 tools
mise ⇢ node@24.22.3              0ms · already installed
mise ⇢ aqua:biomejs/biome@2.6.8  0ms · already installed
mise ⇢ watchexec@2.8.0           0ms · already installed
mise ⇢ fnox@1.48.0               0ms · already installed
mise ████████████████ 4/4 · installed 0 tools · 4 already installed in 1ms
mise all tools are installed
mise bootstrap: running `bootstrap` task
[bootstrap:docker] $ user="$(id -un)"
[bootstrap:docker] Finished in 5.8ms
…（gpg 鍵の生成と pass init。Secrets 章で）
Finished in 14.4ms
```

- 宣言した部分: すでにその状態なので、差分なし
- bootstrap タスク: 実行はされるが、ガードで何もしない
- 何度流してもよい。設定を足したら、もう一度 `mise bootstrap`

---

## 到達点

```text
clone → trust → install → run → [bootstrap] → secrets
```

Rootless Docker がそろった。でも DB を起動するにはパスワードが要る

→ 平文で配らずに渡す

---

# Secrets

---

<style scoped>pre { font-size: 0.5em; } ul { font-size: 0.85em; }</style>

## DB のパスワードをどう渡すか

パスワードがないと、DB は起動しない

```text
$ docker compose up db
[+] up 2/2
 ✔ Network meeting-room-api_default Created                                 0.0s
 ✔ Container meeting-room-api-db-1  Created                                 0.1s
Attaching to db-1
Container meeting-room-api-db-1 environment variable "DB_PASSWORD" required by secret "meeting-room-api_db_password" is not set
environment variable "DB_PASSWORD" required by secret "meeting-room-api_db_password" is not set
```

- よくあるのは「この `.env` をコピーしてね」と平文で配るやり方。でも
  - チャットやメールに値が残る。誤ってコミットされることもある
  - `[env]` やシェルに入れると、**すべてのコマンド**に値が見える
  - 誰が持っているか分からず、メンバーが抜けても追えない

→ **平文で配らず、許可したタスクにだけ渡したい**

---

<style scoped>table, ul { font-size: 0.9em; }</style>

## fnox・pass・gpg の役割分担

| 道具 | 役割 |
|---|---|
| **mise** | タスクの `secrets = [...]` でシークレットの利用を許可する。値は許可したタスクにだけ渡る |
| **fnox** | `fnox.toml` に「どのシークレットが、どこにあるか」を書く。値は書かない |
| **pass** | 値の置き場所（`~/.password-store`）。リポジトリには入れない |
| **gpg** | pass の値を暗号化・復号する鍵 |

- Bootstrap（`bootstrap:secrets`）が担うのは「**入れ物**」まで: pass・pinentry の導入、gpg 鍵の生成、`pass init`
- 「**中身**」の値は人が入れる: 物語ではチームの pass ストアから受け取る／サンプルでは `fnox set DB_PASSWORD` で自分で入れる

---

<style scoped>pre { font-size: 0.6em; } p { font-size: 0.85em; }</style>

## `[secrets.fnox]` とタスクの `secrets`

`meeting-room-api/mise.toml`（Secrets 章の行だけを抜き出し）

```toml
[settings]
experimental = true # [secrets.fnox] は experimental

[env]
GPG_TTY = "{{ exec(command='tty -s && tty || true') }}"

[secrets.fnox]

[bootstrap.packages]
"apt:pass" = "latest"
"apt:pinentry-curses" = "latest" # 別の pinentry があると依存として入らないため明示する

[tasks."db:up"]
secrets = ["DB_PASSWORD"]

[tasks.dev]
secrets = ["DB_PASSWORD"]
```

⚠ `[secrets.fnox]` とタスクの `secrets` は **experimental**（mise 2026.10.4 以降、`experimental = true` が必要）
experimental を避けるなら `run = "fnox exec -- <cmd>"` でラップする方法もある

---

## `fnox.toml`: どのシークレットが、どこにあるか

`meeting-room-api/fnox.toml`

```toml
root = true

# 値は pass（~/.password-store）に gpg で暗号化して置く。ストアはリポジトリに入れない
[providers.pass]
type = "password-store"
prefix = "meeting-room-api/"

[secrets]
DB_PASSWORD = { provider = "pass", value = "DB_PASSWORD" }
```

- `root = true`: これより上のディレクトリの `fnox.toml` を読まない
- 書くのは置き場所だけ（`~/.password-store/meeting-room-api/DB_PASSWORD.gpg`）。値はコミットしない

---

<style scoped>pre { font-size: 0.6em; }</style>

## `compose.yaml`: コンテナにはファイルで渡す

`meeting-room-api/compose.yaml`（パスワードの行だけを抜き出し）

```yaml
services:
  db:
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password # パスワードは値ではなくファイルで渡す
    secrets:
      - db_password

secrets:
  db_password:
    environment: DB_PASSWORD # mise が許可したタスク（db:up・dev）にだけ渡す環境変数から作る
```

- `environment:` で値を渡すと、`docker inspect` に平文で残る
- `${DB_PASSWORD:?...}` の必須チェックは書かない。タスクの外の `docker compose ps` / `logs` / `exec` も動く

---

## 許可したタスクにだけ届く

<style scoped>pre { font-size: 0.6em; margin: 0.2em 0; } p { margin: 0.4em 0; }</style>

許可したタスク: 値が届き、DB が起動する

```text
$ mise run db:up
[db:up] secrets: asking fnox for DB_PASSWORD
[db:up] $ docker compose up -d --wait
…（Network と Container の Creating〜Started の 6 行を省略）
 Container meeting-room-api-db-1 Waiting
 Container meeting-room-api-db-1 Healthy
```

`[env]` には流れない

```text
$ mise env | grep DB_PASSWORD
$
```

コンテナにも値は残らない（残るのはファイルのパスだけ）

```text
$ docker inspect meeting-room-api-db-1 | grep PASSWORD
                "POSTGRES_PASSWORD_FILE=/run/secrets/db_password",
```

---

## チームでの共有

pass のストアをメンバー全員の鍵で暗号化し、git で共有する（サンプルでは実演しない）

```sh
pass init 鍵1 鍵2 鍵3              # 全員の公開鍵で暗号化し直す
pass git init
pass git remote add origin <url>
pass git push                      # 以後、pass が変更のたびにコミットする
```

- 新メンバーは公開鍵を渡し、`pass init` に足してもらってから clone する
- ⚠ メンバーを外したら、**値のローテーションが必要**
  - `pass init` から外しても、git の履歴に残る古い暗号文は復号できてしまう

---

## SOPS / age との比較

<style scoped>table { font-size: 0.7em; }</style>

| | fnox + pass | SOPS（`[env]`） | age（`[env]`） |
|---|---|---|---|
| 値を受け取るもの | 許可したタスクだけ | `[env]` を読むすべて（シェル・全タスク・`mise env`） | 同左 |
| コミットするもの | `fnox.toml`（置き場所だけ） | 暗号化した `.env.json` など | `mise.toml` 内の暗号文 |
| 出力マスク | 自動（`[redacted]`） | `redact = true` を付けたとき | 既定でマスク |
| 状態 | experimental | 安定 | experimental |

SOPS / age は値が `[env]` 全体に平文で流れる。fnox + pass は許可したタスクにだけ渡る

<small>※ secrets を持つタスクは `mise bootstrap` から起動できない。bootstrap 側では `[bootstrap.secrets]` か `fnox exec -- mise bootstrap` を使う</small>

---

<style scoped>pre { font-size: 0.55em; margin: 0.2em 0; } p { margin: 0.3em 0; } ul { font-size: 0.8em; }</style>

## 合流: `mise run dev`

端末 1

```text
$ mise run dev
[deps] sources up-to-date, skipping
[db:up] secrets: asking fnox for DB_PASSWORD
[db:up] $ docker compose up -d --wait
…（Network と Container の Creating〜Waiting を省略）
[db:up]  Container meeting-room-api-db-1 Healthy
[db:up] Finished in 2.83s
[dev] $ node --watch src/server.ts
[dev] listening on :3000
```

端末 2

```text
$ curl localhost:3000/rooms
[{"id":1,"name":"会議室 A","capacity":6},{"id":2,"name":"会議室 B","capacity":10},{"id":3,"name":"会議室 C","capacity":4}]
```

- Tasks: `deps` は `depends` と `sources` でスキップされ、`node` は `[tools]` の版が動く
- Bootstrap: `docker compose` は Rootless Docker で DB を動かす
- Secrets: `DB_PASSWORD` は許可した `db:up` と `dev` にだけ届き、コンテナにはファイルで渡る

---

## 到達点

```text
[clone] → [trust] → [install] → [run] → [bootstrap] → [secrets]
```

DB のパスワードを平文で配らずに渡し、`mise run dev` で API が動いた

→ 1 日目のゴールに着いた

---

# まとめ

---

## clone から `mise run dev` までのコマンド一覧

```sh
git clone https://github.com/backpaper0/tech-talks-public.git && cd tech-talks-public/mise/meeting-room-api
mise trust && mise install   # mise の基本
mise run check               # Tasks（lint ∥ test）
mise bootstrap               # Bootstrap（Docker と、シークレットの入れ物）
fnox set DB_PASSWORD         # Secrets（値だけは自分の手で）
mise run dev                 # 合流: API が起動する
```

チームでは、1 行目は `meeting-room-api` の clone になり、`DB_PASSWORD` はチームの pass ストアから受け取る

- このサンプルで使う機能のうち、experimental なのは `[secrets.fnox]` とタスクの `secrets` だけ（`[settings] experimental = true` が必要）。`mise bootstrap` は experimental ではない（mise 2026.11.8 で確認）

---

## 持ち帰ってほしい 3 点

1. `mise.toml` 1 つに、ツール・タスク・マシンの準備・シークレットの入れ物まで、チームの開発環境を宣言できる
2. 新メンバーは URL を受け取るだけで、`trust → install → bootstrap → mise run dev` と進めれば、その日のうちに API を動かせる
3. シークレットは平文で配らない。fnox + pass + gpg なら許可したタスクにだけ渡り、コンテナにはファイルで渡せる

---

## 公式リファレンス

| 対象 | URL |
|---|---|
| mise Tasks | https://mise.jdx.dev/tasks/ |
| mise Bootstrap | https://mise.jdx.dev/bootstrap.html |
| mise Secrets | https://mise.jdx.dev/environments/secrets/ |
| fnox | https://fnox.jdx.dev/ |
| pass（password-store） | https://www.passwordstore.org/ |
| GnuPG | https://gnupg.org/documentation/ |
