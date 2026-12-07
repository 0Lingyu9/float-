"use client";

import { useEffect } from "react";

/**
 * 首屏 CSS 按需加载。
 *
 * 原先 app/globals.css 一次性 @import 了 32 个样式文件，打包成一个 1.6MB 的
 * render-blocking CSS。开屏只会用到 tokens/base/account/phone-shell 四个，
 * 其余 27 个（聊天、游戏、小红书、酒馆……）白等下载和解析，Android WebView
 * 上这段就是白屏/卡顿的主要来源之一。
 *
 * 现在 globals.css 只留首屏 4 个 + tailwind；剩下的在这里用 `?deferred`
 * 交给 webpack 的 asset/resource 规则产出独立 css 文件（不参与首屏 CSS 包），
 * 桌面壳挂载后逐帧挂 <link>，切到某个 App 时再确保它那一份到齐。
 */
// @ts-expect-error —— ?deferred 由 next.config.mjs 的 asset/resource 规则处理，TS 不认识
import componentsCss from "../styles/components.css?deferred";
// @ts-expect-error
import chatCss from "../styles/chat.css?deferred";
// @ts-expect-error
import characterCss from "../styles/character.css?deferred";
// @ts-expect-error
import animationsCss from "../styles/animations.css?deferred";
// @ts-expect-error
import musicCss from "../styles/music.css?deferred";
// @ts-expect-error
import mixologyCss from "../styles/mixology.css?deferred";
// @ts-expect-error
import calendarCss from "../styles/calendar.css?deferred";
// @ts-expect-error
import diaryCss from "../styles/diary.css?deferred";
// @ts-expect-error
import storyCss from "../styles/story.css?deferred";
// @ts-expect-error
import vnCss from "../styles/vn.css?deferred";
// @ts-expect-error
import dwellingCss from "../styles/dwelling.css?deferred";
// @ts-expect-error
import checkphoneCss from "../styles/checkphone.css?deferred";
// @ts-expect-error
import blackMarketCss from "../styles/black-market.css?deferred";
// @ts-expect-error
import gameCss from "../styles/game.css?deferred";
// @ts-expect-error
import appMarketCss from "../styles/app-market.css?deferred";
// @ts-expect-error
import realityBridgeCss from "../styles/reality-bridge.css?deferred";
// @ts-expect-error
import xiaohongshuCss from "../styles/xiaohongshu.css?deferred";
// @ts-expect-error
import worldBuilderCss from "../styles/world-builder.css?deferred";
// @ts-expect-error
import interviewCss from "../styles/interview-magazine.css?deferred";
// @ts-expect-error
import cocreateCss from "../styles/cocreate.css?deferred";
// @ts-expect-error
import qaCss from "../styles/qa.css?deferred";
// @ts-expect-error
import perceptionCss from "../styles/perception.css?deferred";
// @ts-expect-error
import phoneWidgetCss from "../styles/phone-widget.css?deferred";
// @ts-expect-error
import walletCss from "../styles/wallet.css?deferred";
// @ts-expect-error
import walletFormsCss from "../styles/wallet-forms.css?deferred";
// @ts-expect-error
import toyDeviceCss from "../styles/toy-device.css?deferred";

const DEFERRED: Record<string, string> = {
  components: componentsCss,
  chat: chatCss,
  character: characterCss,
  animations: animationsCss,
  music: musicCss,
  mixology: mixologyCss,
  calendar: calendarCss,
  diary: diaryCss,
  story: storyCss,
  vn: vnCss,
  dwelling: dwellingCss,
  checkphone: checkphoneCss,
  "black-market": blackMarketCss,
  game: gameCss,
  "app-market": appMarketCss,
  "reality-bridge": realityBridgeCss,
  xiaohongshu: xiaohongshuCss,
  "world-builder": worldBuilderCss,
  "interview-magazine": interviewCss,
  cocreate: cocreateCss,
  qa: qaCss,
  perception: perceptionCss,
  "phone-widget": phoneWidgetCss,
  wallet: walletCss,
  "wallet-forms": walletFormsCss,
  "toy-device": toyDeviceCss,
};

// 某个 App 真正需要的样式（桌面壳 activeApp 的 id → 样式键）。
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
  const href = DEFERRED[name];
  if (!href) return;
  loaded.add(name);
  if (document.querySelector(`link[data-deferred-css="${name}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.deferredCss = name;
  document.head.appendChild(link);
}

/** 预热全部延后样式：逐帧注入，不与首屏抢带宽/主线程。 */
function warmAll(): void {
  const names = Object.keys(DEFERRED);
  let i = 0;
  const step = () => {
    if (i >= names.length) return;
    inject(names[i++]);
    if (i < names.length) requestAnimationFrame(step);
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
