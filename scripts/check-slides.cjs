// Marp でビルドしたスライド（--template bare の HTML）を Chrome で開き、
// 枠からはみ出した要素があるスライドを報告する。はみ出しがあれば終了コード 1。
// 使い方: node scripts/check-slides.cjs <slides.html>
const path = require("node:path");
const puppeteer = require("puppeteer-core");

const htmlPath = process.argv[2];
if (!htmlPath) {
  console.error("usage: check-slides.cjs <slides.html>");
  process.exit(2);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome-stable",
    timeout: 30_000,
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(30_000);
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto(`file://${path.resolve(htmlPath)}`, { waitUntil: "load" });
    // フォントの読み込みと、Marp の自動縮小（marp-pre など）が反映されるのを待つ
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    });

    const overflows = await page.evaluate(() =>
      [...document.querySelectorAll("section")].flatMap((section, i) => {
        const box = section.getBoundingClientRect();
        // 拡大縮小されていても、スライドの座標（1280x720 など）に直して比べる
        const scale = box.width / section.offsetWidth;
        const tolerance = 1;
        const out = [];
        for (const child of section.children) {
          const r = child.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          const over = {
            top: (box.top - r.top) / scale,
            bottom: (r.bottom - box.bottom) / scale,
            right: (r.right - box.right) / scale,
          };
          const sides = Object.entries(over)
            .filter(([, px]) => px > tolerance)
            .map(([side, px]) => `${side} +${Math.round(px)}px`);
          if (sides.length > 0) out.push(sides.join(", "));
        }
        if (out.length === 0) return [];
        const heading = section.querySelector("h1, h2")?.textContent.trim() ?? "";
        return [{ page: i + 1, heading, sides: [...new Set(out)] }];
      }),
    );

    for (const o of overflows) {
      console.log(`${o.page} ページ「${o.heading}」がはみ出している: ${o.sides.join(" / ")}`);
    }
    if (overflows.length > 0) process.exitCode = 1;
    else console.log("はみ出しているスライドはない");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
