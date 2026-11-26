# 会議室予約 API（題材プロジェクトのサンプル）

mise 発表「新メンバーの 1 日目」で、新メンバーが着任する題材プロジェクトです。Node.js（TypeScript）の小さな API で、`GET /rooms` が会議室の一覧を JSON で返します。

## 手順

発表のまとめのスライドと同じ 6 行です。外部サービスへの登録は要りません。

```sh
git clone https://github.com/backpaper0/tech-talks-public.git && cd tech-talks-public/mise/meeting-room-api
mise trust && mise install   # mise の基本
mise run check               # Tasks（lint ∥ test）
mise bootstrap               # Bootstrap（Docker と、シークレットの入れ物）
fnox set DB_PASSWORD         # Secrets（値だけは自分の手で）
mise run dev                 # 合流: API が起動する
```

別の端末で `curl localhost:3000/rooms` を打つと、会議室の一覧が JSON で返ります。

1. clone して、このディレクトリに入る。
2. `mise trust`: このディレクトリの `mise.toml` を信頼する。発表リポジトリのルートの `mise.toml` は読まないので（`.miserc.toml`）、ここで trust するだけでよい。`mise install`: `[tools]` のツール（node、Biome、watchexec、fnox）を入れる。
3. `mise run check`: `lint`（Biome）と `test`（`node --test`）を並列に実行する。初回は `test` の前に `deps`（`npm ci`）も走る。2 回目以降は、`package-lock.json` が変わらなければ `deps` はスキップされる。
4. `mise bootstrap`: Rootless Docker と、シークレットの入れ物（pass・pinentry・gpg 鍵・`pass init`）をそろえる。詳しくは「マシンの準備」。
5. `fnox set DB_PASSWORD`: DB のパスワードに、自分で決めた値を入れる。
6. `mise run dev`: DB を起動し、API を動かす。

### 物語との違い

- 発表の物語では、架空のリポジトリ `github.com/example/meeting-room-api` を clone し、そのルートで `mise trust` します。実際には、このサンプルは発表リポジトリ `tech-talks-public` の中（`mise/meeting-room-api/`）にあるので、`tech-talks-public` を clone してこのディレクトリに入ります。
- 物語では、`DB_PASSWORD` はチームの pass ストアから受け取ります（チームでの共有）。サンプルにはチームがないので、`fnox set DB_PASSWORD` で自分で決めた値を入れます。DB はその値で初めて作られるので、どんな値でも動きます。
- スライドの実行結果のパスは `/home/you/meeting-room-api` に置き換えています。

## タスク

| タスク | 中身 |
|---|---|
| `deps` | `npm ci`。`package-lock.json` が変わったときだけ実行する |
| `lint` | `biome check` |
| `test` | `node --test`。`test/` の `*.test.ts` を拾う。DB は要らない |
| `check` | `lint` と `test` を並列に実行する |
| `build` | `tsc` で本番用の JavaScript を `dist/` に出す。`src/` と `tsconfig.json` が変わらなければスキップされる |
| `db:up` | `docker compose up -d --wait` で DB（PostgreSQL）を起動し、ヘルスチェックが通るまで待つ。`DB_PASSWORD` を受け取る |
| `dev` | `deps` と `db:up` のあとに `node --watch src/server.ts` で API を起動する（`:3000`）。`DB_PASSWORD` を受け取る |
| `bootstrap` | `bootstrap:docker` と `bootstrap:secrets` を呼ぶ。`mise bootstrap` が最後に実行する |
| `bootstrap:docker` | Rootless Docker をセットアップする（subuid / subgid、linger、rootful のソケットの削除、`dockerd-rootless-setuptool.sh install`）。済んでいる手順は飛ばす |
| `bootstrap:secrets` | gpg 鍵を作り、`pass init` する（シークレットの入れ物）。済んでいれば何もしない。`interactive = true` なので、ほかのタスクと同時には動かない |

- `mise watch test` で、`src/` や `test/` の `.ts` を保存するたびにテストを実行し直す。何を監視するかは `test` タスクの `sources` で決まる。
- `test` は `outputs` を持たないので、`sources` が前回から変わっていなければスキップされる。必ず流したいときは `mise run --force test`。

## マシンの準備（`mise bootstrap`）

```sh
mise bootstrap
```

WSL2 Ubuntu 26.04 を想定しています。sudo を使います。`mise.toml` の `[bootstrap.*]` の宣言に従って、Docker 公式の apt リポジトリを足し、パッケージ（Docker の 6 つと、シークレット用の `pass`・`pinentry-curses`）を入れ、rootful の Docker デーモンを止めます。最後に `bootstrap` タスクが Rootless Docker と gpg 鍵・pass のストアを用意します。何度流しても、済んでいるものはそのままです。

- Docker 公式の手順ですでに `/etc/apt/sources.list.d/docker.list`（`signed-by=/etc/apt/keyrings/docker.asc`）を置いている場合、mise が書く `mise-docker.sources` と鍵の指定がぶつかり、`apt-get update` が `Conflicting values set for option Signed-By` で止まります。`mise-docker.sources` は書き込まれた後なので、直すまでは `mise bootstrap` だけでなく `sudo apt-get update` も同じエラーになります。mise に任せるなら、古い方を消してから流し直してください。

  ```sh
  sudo rm /etc/apt/sources.list.d/docker.list /etc/apt/keyrings/docker.asc
  mise bootstrap
  ```

## DB のパスワードを入れて API を動かす（`fnox set` と `mise run dev`）

```sh
fnox set DB_PASSWORD
mise run dev
```

1. `fnox set DB_PASSWORD`: 自分で決めた値を入れる（入力は表示されない）。値は gpg で暗号化され、`~/.password-store/meeting-room-api/DB_PASSWORD.gpg` に保存される。ストアはリポジトリには入らない。発表の物語では、チームの pass ストアから受け取る想定です。
2. `mise run dev`: `deps`（変わっていなければスキップ）→ `db:up`（DB を起動して `Healthy` まで待つ）→ API の起動（`listening on :3000`）。別の端末で `curl localhost:3000/rooms` を打つと、`db/init.sql` の会議室の一覧が JSON で返る。止めるときは Ctrl+C（DB は動いたまま。止めるなら `docker compose down`、データも消すなら `docker compose down -v`）。

`DB_PASSWORD` は、`secrets = ["DB_PASSWORD"]` を付けた `db:up` と `dev` にだけ届きます。確かめられること:

```sh
docker compose up db                                    # DB_PASSWORD がないので起動しない（Compose のエラー）
mise env | grep DB_PASSWORD                             # 何も出ない
docker inspect meeting-room-api-db-1 | grep PASSWORD    # POSTGRES_PASSWORD_FILE のパスだけ。値は残らない
docker compose exec db psql -c 'SELECT * FROM rooms'    # DB の中を見る（psql は別に入れなくてよい）
```

- パスワードは環境変数ではなく、Compose の `secrets:` からファイル（`/run/secrets/db_password`）で渡します。`environment:` に値を書くと `docker inspect` に平文で残るためです。`${DB_PASSWORD:?...}` の必須チェックも書いていません（タスクの外の `docker compose ps` / `logs` / `exec` が補間エラーで止まるため）。
- DB のユーザー名・DB 名・ホスト・ポートはシークレットではないので、`mise.toml` の `[env]` と `compose.yaml` に平文で書いています。
- pinentry（gpg のパスフレーズ入力）は、`mise run dev` 1 回につき多くても 1 回です。mise は 1 回の実行で fnox に 1 度だけ問い合わせ、その値を `db:up` と `dev` の両方に渡します（`secrets: asking fnox for DB_PASSWORD` は `db:up` にだけ出る）。2 回目以降の `mise run` は gpg-agent のキャッシュが効いている間は聞かれません。
- `GPG_TTY` は `.bashrc` ではなく `mise.toml` の `[env]` で宣言しています。TTY のない環境（IDE・CI など）では空になり、mise はエラーで止まりません。`mise activate` 済みのシェルから別の端末へ環境を引き継ぐと、`GPG_TTY` に古い tty が残ることがあります。pinentry が出ないときは、このディレクトリに入り直すか、新しいシェルを開いてください。
- `fnox set` は `fnox.toml` の `DB_PASSWORD` の行を書き直すことがあります（`DB_PASSWORD = {` が `DB_PASSWORD= {` になる。差分は空白だけで、`git checkout fnox.toml` で戻せます）。
- Rootless Docker は、`nosuid`・`nodev` の付いた tmpfs（`/tmp` など）の上のファイルを `:ro` でマウントできません。`/tmp` の下に clone すると、`db:up` が `remount-ro … operation not permitted` で止まります。ホームの下など、ふつうのディレクトリに clone してください。
- `[secrets.fnox]` とタスクの `secrets` は experimental な機能です（mise 2026.10.4 以降、`experimental = true` が必要）。mise 2026.11.8 で `experimental = true` を外すと、`secrets` を持つタスク（`db:up`・`dev`）が `mise secrets is experimental` で止まります。`[bootstrap.*]`（apt のリポジトリ・パッケージ・サービス）と `mise bootstrap` は experimental ではなく、外しても警告なしで動きます（`[bootstrap.settings]` は experimental ですが、このサンプルでは使っていません）。

## 構成

- `mise.toml`: ツール、環境変数（DB の接続情報と `GPG_TTY`）、シークレット（`[secrets.fnox]`）、タスク、マシンの準備（`[bootstrap.*]`）
- `fnox.toml`: `DB_PASSWORD` を pass（`meeting-room-api/DB_PASSWORD`）から読む設定。値は書かない
- `compose.yaml`: DB（PostgreSQL）。パスワードは `secrets:` からファイルで渡す。ヘルスチェック付き
- `db/init.sql`: 初期データ（会議室）。DB を初めて起動したときに入る
- `src/server.ts`: `dev` で動かす入口。`pg` で会議室の一覧を取る実装を `src/app.ts` に渡し、`:3000` で待ち受ける
- `.miserc.toml`: このディレクトリより上（発表リポジトリのルート）の `mise.toml` を読まないための設定（`ceiling_paths`）。ルートにあるスライドのビルド用のツールやタスクを継承せず、サンプルを単独で完結させる
- `src/app.ts`: API。会議室の一覧を取る部分（DB へのアクセス）は外から渡す
- `test/rooms.test.ts`: テストの中でサーバーを起動し、`GET /rooms` のステータスと JSON を確かめる。DB の代わりに決まった会議室を返す差し替えを渡す
- `biome.json`: Biome の設定（インデントを npm に合わせてスペースにし、`dist/` と Markdown を対象から外す）

生成物（`node_modules/`、`dist/`）は、発表リポジトリのルートの `.gitignore` で除いています。
