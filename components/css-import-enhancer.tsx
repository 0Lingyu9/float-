"use client";

import { useEffect } from "react";

/**
 * 首屏 CSS 按需加载。
 *
 * 原先 app/globals.css 一次性 @import 了 32 个样式文件，打包成一个 1.6MB 的
 * render-blocking CSS。开屏只会用到 tokens/base/account/phone-shell 四个，
 * 其余 26 个（聊天、游戏、小红书、酒馆……）白等下载和解析，Android WebView
 * 上这段就是白屏/卡顿的主要来源之一。
 *
 * 现在 globals.css 只留首屏必需的那几个；剩下的由 scripts/copy-deferred-css.mjs
 * 复制到 public/styles/，这里在首屏可交互之后按帧挂 <link>，切到某个 App 时
 * 再确保它那一份到齐。
 */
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
] as const;

// 某个 App 真正需要的样式（桌面壳 activeApp 的 id → 样式名）。
// 没列到的 App 依赖启动后那一轮预热，不需要单独声明。
const APP_CHUNKS: Record<string, string[]> = {
  chat: ["chat", "character"],
  characters: ["character", "components"],
  calendar: ["calendar"],
  diary: ["diary"],
  story: ["story"],
  vnmode: ["vn"],
  dwelling: ["dwelling"],
  checkphone: ["checkphone"],
  game: ["game"],
  appmarket: ["app-market"],
  realitybridge: ["reality-bridge"],
  xiaohongshu: ["xiaohongshu"],
  mixology: ["mixology"],
  cocreate: ["cocreate"],
  qa: ["qa"],
  music: ["music"],
  wallet: ["wallet", "wallet-forms"],
  shopping: ["black-market"],
};

const loaded = new Set<string>();

function inject(name: string): void {
  if (typeof document === "undefined") return;
  if (loaded.has(name)) return;
  loaded.add(name);
  if (document.querySelector(`link[data-deferred-css="${name}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `/styles/${name}.css`;
  link.dataset.deferredCss = name;
  document.head.appendChild(link);
}

/** 预热全部延后样式：逐帧注入，避免一次性堵住主线程。 */
function warmAll(): void {
  let i = 0;
  const step = () => {
    if (i >= DEFERRED.length) return;
    inject(DEFERRED[i]);
    i += 1;
    if (i < DEFERRED.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function CSSImportEnhancer() {
  useEffect(() => {
    const idle = (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }).requestIdleCallback;
    if (typeof idle === "function") {
      const handle = idle(warmAll, { timeout: 2500 });
      return () => {
        (window as Window & { cancelIdleCallback?: (h: number) => void })
          .cancelIdleCallback?.(handle);
      };
    }
    const timer = window.setTimeout(warmAll, 800);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}

/** 切到某个 App 时调用，确保它的样式已注入（预热还没轮到的情况）。 */
export function ensureAppStyles(appId: string | null | undefined): void {
  if (!appId) return;
  const names = APP_CHUNKS[appId];
  if (!names) return;
  for (const name of names) inject(name);
}
