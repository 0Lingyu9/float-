# float 源码 · 部署到 Netlify（应用市场 / 特调 上云）

这是可正常构建的 Next.js 源码（含全部 `/api` 后端路由）。按下面做即可上线。

## 1. 推代码
- 推到 GitHub 或 Gitee（Gitee 对国内更快）。已排除 node_modules/.next/out/android-shell，Netlify 会自动 `npm install`。
- 仓库根已有 `netlify.toml`（build `npm run build`、publish `.next`、装 `@netlify/plugin-nextjs`），无需手改。

## 2. Netlify
- Add new site → Import from Git → 选仓库。
- 环境变量 `NODE_VERSION` = `20`。
- 其余保持默认，部署。

## 3. Supabase 建表（SQL Editor 整段粘贴 Run）
- 主项目 `float`：`docs/supabase-all-in-one.sql`（应用市场/黑市/大厅等全含；只想要市场可只跑 `docs/custom-app-market-supabase.sql`）
- 特调 `tetiao`：`docs/mixology-supabase.sql`

## 4. Netlify 环境变量（服务端用，勿放进 App / 勿外传）
```
NEXT_PUBLIC_SELF_HOSTED_MODE=true
SUPABASE_URL=<float 项目 URL>
SUPABASE_SERVICE_ROLE_KEY=<float service_role>
MIXOLOGY_SUPABASE_URL=<tetiao 项目 URL>
MIXOLOGY_SUPABASE_SERVICE_ROLE_KEY=<tetiao service_role>
# 可选
APP_MARKET_ADMIN_KEY=<自己设的长随机串>
```
> service_role 只填这里，别公开。

## 5. 完成
部署成功得到 `https://xxx.netlify.app`，打开即可用应用市场/特调（新库大厅一开始为空，发第一个就有）。
想装成 App：浏览器「添加到主屏幕」；或让我把安卓壳的 SITE_URL 指到这个网址重打包。
