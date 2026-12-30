# 开发指南 · Development

Node.js 24 · Python 3.10+

| 命令 / Command | 用途 / Purpose |
|---|---|
| `npm ci` | 安装依赖 / Install dependencies |
| `npm run dev` | 本地演示，含模拟数据 / Local demo with sample ratings |
| `npm test && npm run typecheck` | 自动测试与类型检查 / Tests and type checks |
| `npm run pages:sync` | 同步目录和成绩并导出静态站 / Refresh and export Pages |
| `npm run pages:build` | 使用仓库快照导出 / Export from checked-in snapshots |
| `node tests/pages.mjs` | 用 Chrome 测试静态版，模拟 GitHub / Test the export in Chrome with mocked votes |

## 可选站内登录 · Optional in-page sign-in

GitHub Pages 只运行静态版。以下配置仅用于独立 HTTPS 单进程 Next.js 服务，未在公开站启用。创建 GitHub App，仅授予 Issues 读写权限，只安装到评分仓库。回调地址为 `HB_ORIGIN/api/github/callback`。将以下变量放在服务端的 `.env.local`，执行 `npm run build && npm start`。

GitHub Pages serves the static version. For a separate single-process HTTPS Next.js host, install a GitHub App only on the ratings repository with Issues read/write permission. Set its callback to `HB_ORIGIN/api/github/callback`. Put these settings in the server’s `.env.local`, then run `npm run build && npm start`.

```dotenv
NEXT_PUBLIC_HB_REPO=owner/HumanBench
NEXT_PUBLIC_HB_AUTH=1
HB_ORIGIN=https://your-host.example
HB_CLIENT_ID=
HB_CLIENT_SECRET=
```

令牌只保存在服务端内存，重启或会话过期后需要重新登录。所有评分仍是公开 Issue。不要提交密钥。

Tokens stay in server memory. Restarting the process or reaching session expiry requires signing in again. Reviews are public GitHub issues. Never commit secrets.

[GitHub App 授权 / Authorization](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) · [计分 / Scoring](../lib/scoring.ts) · [版本匹配 / Version matching](../scripts/epoch.py)
