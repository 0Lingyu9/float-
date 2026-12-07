#!/usr/bin/env node
// 把首屏不用的样式从 styles/ 复制到 public/styles/，供运行时按需 <link> 加载。
//
// 为什么不走打包：这些文件如果继续参与 next build 的 CSS 链路，就会被打进首屏
// render-blocking 的大包；用 webpack 的 asset/resource 绕开它，又会在服务端 /
// 客户端两套编译里出现行为差异（构建直接失败）。直接当静态资源放 public/ 最省事：
//   - 不参与任何 CSS 打包，首屏只含核心几个；
//   - next start / Netlify / 静态导出（out/）都会原样带出去，APK 离线包也能用；
//   - 这些文件里没有 @apply / @tailwind / 嵌套，是纯 CSS，不需要 postcss 处理；
//   - url() 全是绝对路径（/fonts/...、/images/...），换目录不影响引用。
//
// 唯一代价是不做压缩。Netlify 会对文本资源自动 gzip/brotli，实际传输体积可以接受；
// 相比首屏少等 1.5MB，这点钱值得。
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(projectRoot, "styles");
const outDir = path.join(projectRoot, "public", "styles");

// 与 components/css-import-enhancer.tsx 里的 DEFERRED 列表保持一致。
// 核心样式（tokens/base/account/phone-shell/widgets/immersive-design/fonts）不在这里，
// 它们由 app/globals.css 与 app/layout.tsx 直接引入。
const DEFERRED = [
  "components",
  "chat",
  "character",
  "animations",
  "music",
  "mixology",
  "calendar",
  "diary",
  "story",
  "vn",
  "dwelling",
  "checkphone",
  "black-market",
  "game",
  "app-market",
  "reality-bridge",
  "xiaohongshu",
  "world-builder",
  "interview-magazine",
  "cocreate",
  "qa",
  "perception",
  "phone-widget",
  "wallet",
  "wallet-forms",
  "toy-device",
];

async function main() {
  await mkdir(outDir, { recursive: true });
  let copied = 0;
  let missing = [];

  for (const name of DEFERRED) {
    const from = path.join(srcDir, `${name}.css`);
    const to = path.join(outDir, `${name}.css`);
    try {
      await stat(from);
    } catch {
      missing.push(name);
      continue;
    }
    await copyFile(from, to);
    copied += 1;
  }

  if (missing.length > 0) {
    console.warn(`[deferred-css] 以下样式不存在，已跳过：${missing.join(", ")}`);
  }

  const files = await readdir(outDir);
  let total = 0;
  for (const f of files) {
    if (f.endsWith(".css")) {
      total += (await stat(path.join(outDir, f))).size;
    }
  }
  console.log(
    `[deferred-css] 已复制 ${copied} 个样式到 public/styles（共 ${(total / 1024).toFixed(0)} KB）`
  );
}

main().catch((error) => {
  console.error("[deferred-css] 复制失败：", error);
  process.exit(1);
});
