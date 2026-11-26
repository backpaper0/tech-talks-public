// Pages サイトの発表一覧 index.html を生成する。
// 各発表の slides.md の front matter（title・date・event）から作る。
// 使い方: node scripts/build-site-index.cjs <出力先の index.html> <発表ディレクトリ>...
const fs = require("node:fs");
const path = require("node:path");

const REPO = "https://github.com/backpaper0/tech-talks-public";

const [outPath, ...talkDirs] = process.argv.slice(2);
if (!outPath || talkDirs.length === 0) {
  console.error("usage: build-site-index.cjs <index.html> <talk-dir>...");
  process.exit(2);
}

// front matter の `key: value` の行だけを読む（入れ子や複数行の値は使わない）
function readFrontMatter(file) {
  const text = fs.readFileSync(file, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) throw new Error(`${file}: front matter がない`);
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    fm[kv[1]] = String(kv[2]).replace(/^(["'])(.*)\1$/, "$2");
  }
  return fm;
}

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const talks = talkDirs.map((dir) => {
  dir = dir.replace(/\/+$/, "");
  const file = path.join(dir, "slides.md");
  const fm = readFrontMatter(file);
  for (const key of ["title", "date", "event"]) {
    if (!fm[key]) throw new Error(`${file}: front matter に ${key} がない`);
  }
  // 「タイトル ～サブタイトル～」をタイトルとサブタイトルに分ける
  const t = fm.title.match(/^(.*?)\s*～(.*)～\s*$/);
  // assets 以外のサブディレクトリを、動くサンプルとして載せる
  const samples = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== "assets")
    .map((e) => e.name)
    .sort();
  return {
    dir,
    title: t ? t[1] : fm.title,
    subtitle: t ? t[2] : "",
    date: fm.date,
    event: fm.event,
    samples,
  };
});
// 新しい発表を上にする
talks.sort((a, b) => b.date.localeCompare(a.date) || a.dir.localeCompare(b.dir));

const item = (t) => {
  const links = [`<a href="${REPO}/tree/main/${escape(t.dir)}">原稿</a>`];
  for (const s of t.samples) {
    const label = t.samples.length === 1 ? "サンプル" : `サンプル（${escape(s)}）`;
    links.push(`<a href="${REPO}/tree/main/${escape(t.dir)}/${escape(s)}">${label}</a>`);
  }
  return `
    <li>
      <div class="t"><a href="${escape(t.dir)}/">${escape(t.title)}</a></div>${t.subtitle ? `
      <div>${escape(t.subtitle)}</div>` : ""}
      <div class="muted">${[escape(t.date), escape(t.event), ...links].join(" ・ ")}</div>
    </li>`;
};

const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tech Talks</title>
<style>
  :root { --fg:#1f2328; --muted:#59636e; --line:#d1d9e0; --bg:#fff; --accent:#0969da; }
  @media (prefers-color-scheme: dark) {
    :root { --fg:#f0f6fc; --muted:#9198a1; --line:#3d444d; --bg:#0d1117; --accent:#4493f8; }
  }
  * { box-sizing:border-box; }
  body { margin:0; font-family: system-ui, "Noto Sans CJK JP", sans-serif; color:var(--fg); background:var(--bg); line-height:1.7; }
  a { color:var(--accent); }
  .muted { color:var(--muted); }
  main { max-width:720px; margin:0 auto; padding:48px 16px; }
  h1 { border-bottom:1px solid var(--line); padding-bottom:.3em; }
  ul { padding-left:1.2em; }
  li { margin-bottom:1.2em; }
  .t { font-weight:600; font-size:1.1rem; }
  footer { border-top:1px solid var(--line); margin-top:3em; padding-top:1em; font-size:.875rem; }
</style>
</head>
<body>
<main>
  <h1>Tech Talks</h1>
  <p class="muted"><a href="https://x.com/backpaper0">うらがみ</a>の勉強会の発表資料です。各発表のディレクトリには、スライドの原稿と動くサンプルがあります。</p>
  <ul>${talks.map(item).join("")}
  </ul>
  <footer class="muted">スライド・解説は <a href="${REPO}/blob/main/LICENSE-CC-BY-4.0">CC BY 4.0</a>、サンプルのコードは <a href="${REPO}/blob/main/LICENSE-MIT">MIT</a>。詳しくは <a href="${REPO}#ライセンス">README</a>。ソース: <a href="${REPO}">${REPO.replace("https://", "")}</a></footer>
</main>
</body>
</html>
`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html);
