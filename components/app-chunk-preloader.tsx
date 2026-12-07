"use client";

import { useEffect } from "react";

/**
 * 首屏空闲时预热「点击后才用」的 App chunk。
 *
 * 背景：这些 App 都用 next/dynamic 拆成了独立 chunk，首屏不再下载，
 * 开屏变快；但代价是第一次点开时要现下载，表现为点下去先白一下。
 *
 * 这里在浏览器空闲时逐个触发 dynamic 组件的 preload()，让 chunk 在用户
 * 真正点开之前就进缓存。预热在 requestIdleCallback 里逐帧进行，不抢
 * 首屏的资源，所以不会拖慢开屏。
 */
type Preloadable = unknown; // next/dynamic 运行时自带 preload()，类型声明里没有

/** 每个 App 的 dynamic 组件引用（由 desktop-shell 注入，避免循环依赖）。 */
let sources: Preloadable[] = [];

/** 由 desktop-shell 在模块加载时调用，登记全部可预热组件。 */
export function registerPreloadableAppComponents(components: Preloadable[]): void {
  sources = components;
}

let warmed = false;

function warmOne(index: number): void {
  if (index >= sources.length) return;
  const component = sources[index] as { preload?: () => Promise<unknown> } | null | undefined;
  if (component && typeof component.preload === "function") {
    void component.preload().catch(() => {
      /* 预热失败不影响正常使用：真正点开时 dynamic 会再拉一次 */
    });
  }
  requestAnimationFrame(() => warmOne(index + 1));
}

function warmAll(): void {
  if (warmed) return;
  warmed = true;
  requestAnimationFrame(() => warmOne(0));
}

export function AppChunkPreloader() {
  useEffect(() => {
    const idle = (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }).requestIdleCallback;

    if (typeof idle === "function") {
      const handle = idle(warmAll, { timeout: 4000 });
      return () => {
        (window as Window & { cancelIdleCallback?: (h: number) => void })
          .cancelIdleCallback?.(handle);
      };
    }
    // 老 WebView 没有 requestIdleCallback：等首屏可交互后再开始
    const timer = window.setTimeout(warmAll, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
