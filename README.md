# HumanBench

**Benchmarks tell you what AI can do. People tell you what it's like to use.**

AI 好不好用，用过的人说了算。

[打开 HumanBench](https://winterone-hub.github.io/HumanBench/) · [我的公开评价](https://github.com/WinterOne-hub/HumanBench/issues?q=is%3Aissue+author%3A%40me) · [更新记录](https://github.com/WinterOne-hub/HumanBench/actions/workflows/pages.yml)

## GitHub 公开试用版

浏览和分享无需登录。选中模型填写评价后，在 GitHub 登录并确认创建 Issue。请保留预填标题和正文前两行。账号、分数、使用信息及评语都会公开，请勿填写隐私信息。每个 GitHub 账号对每个模型版本只计最新有效的一票，改分请重新提交。关闭最新 Issue 即可撤票，原文仍公开可见。

公开版不含演示票，也无需配置数据库或 OAuth。页面通过 GitHub 公开接口读取评价，打开页面、切回标签页及每五分钟检查更新，受接口缓存与匿名访问频率限制。实时读取失败时，自动显示上一次部署时经校验的公开评分及同步时间。适合小规模试用。

[GitHub Actions](.github/workflows/pages.yml) 计划每小时第 17 分钟同步 OpenRouter 模型与 Epoch AI 的 8 项测试成绩，也支持手动运行。主分支推送时自动构建。上游数据更新可能有延迟，下载或校验失败时沿用上一次成功部署。新测试集或无法按版本匹配的模型需手动适配。

在 Node.js 24、Python 3.10+ 环境执行 `npm ci` 后，使用 `npm run pages:sync` 联网构建，或 `npm run pages:build` 离线使用仓库快照。输出目录见 `.pages-work/output`。本机安装 Chrome 后运行 `node tests/pages.mjs` 验证子路径和模拟投票，不向 GitHub 写入数据。

## 本地演示截图

[桌面预览](docs/home.png) · [手机预览](docs/mobile.png) · [四款模型对比](docs/compare.png)

## 本地体验

使用 Node.js 24，在项目目录运行以下命令。默认无需账号或密钥。

```sh
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3240
```

打开 [本机首页](http://127.0.0.1:3240)。切换到科研或编程，选近 7 天，点击模型名查看评分分布和 30 天趋势。用表格里的加号选择 2 到 4 个版本，再看相同场景下的分数。按 ⌘ K 或 Ctrl K 可以搜索。右上角的人像入口可查看、修改和删除自己的评价。

当前内置 93 个可评分版本，支持中文、英文和 8 个使用场景。新增版本由 OpenRouter 目录补充，目录时间是平台收录时间。榜单的基础分布按场景和日期模拟，虚构的示例短评单独标注，均未导入数据库。预览中的个人评价按浏览器来源保存在 localStorage。删除评价会同时删除它的旧版本。切换域名、端口或浏览器会看到独立的本地数据。

## 计分与数据

- [计分代码](lib/scoring.ts)按版本计分。每个账号对一个版本保留一条当前评价。改分后重新计算所属场景和日期，旧版本只在个人历史中保留。
- 五星折为十分制，最低 2 分。原始均分用于趋势、7 天和 30 天窗口统计。榜单按未舍入的加权分排序，显示一位小数。
- 加权分为 `(模型总分 + 20 × 同一筛选范围的全站均分) / (评分人数 + 20)`。20 是首版暂定的先验权重。无评分显示横线。推荐率独立统计明确表示愿意推荐的比例。
- 日期按 UTC 划分，含当天。趋势始终展示最近 30 天当前有效评价的每日均分，涨跌为末 7 天均分减首 7 天均分。缺少任一端的样本时不计算涨跌。修改或删除会改变曲线，历史图没有保留当日榜单快照。
- [模型目录](lib/catalog.ts)、[演示样本](lib/demo.ts)、[存储层](lib/store.ts)与[数据库结构](supabase/schema.sql)分开维护。新增版本时一并更新目录、模型表和演示配置。

## 接入独立数据库

1. 在空的 Supabase 项目中依次执行 [schema.sql](supabase/schema.sql) 和 [catalog.sql](supabase/catalog.sql)。这会建立版本表、评价表、私有修改历史和公开评价视图。
2. 在 Supabase Auth 中配置 Google、GitHub、X、Discord、LinkedIn OIDC 和 Facebook OAuth，以及邮箱链接与短信 OTP 服务。将项目的 Auth 回调地址填入各提供商，将实际站点的登录返回路径加入允许跳转列表，登录成功后返回原页面。
3. 复制 [.env.example](.env.example) 为 `.env.local`，填写项目 URL 和浏览器用的 publishable key。联网更新模型表还需服务端的 SUPABASE_SERVICE_ROLE_KEY，切勿给它添加 NEXT_PUBLIC_ 前缀。
4. 重启开发服务或重新构建。两个设置都为空时显示本地演示，配置后读取独立数据库，不迁移演示评价。新库的各模型初始没有评分。

公开视图展示昵称、星级、使用场景、渠道、时长、是否付费、推荐意愿、评价内容和时间。账号 ID 和旧版本只供本人查询。前端按批读取当前公开评价，在浏览器计算总榜。这套方案适用于小规模试用。扩大规模前应将聚合移到服务端，增加内容举报、审核、频率限制和反刷机制，并完成真实 OAuth 回调联调。

## 验证与发布范围

```sh
npm run typecheck
npm test
npm run build
npm run test:ui
```

单元测试使用 PGlite 在内存中执行 PostgreSQL 脚本，并用模拟的登录身份检查隔离、改分和级联删除。界面测试依赖本机 Chrome 与正在运行的 3240 端口演示站，使用独立浏览器上下文。可用 BASE_URL 指向其他本机端口。

项目使用 Next.js、React、TypeScript、CSS 和 SVG。站点、评分算法与数据库结构放在同一仓库，运营数据独立存储。项目尚未选定开源许可证。没有广告、支付或付费排名。

[早期插图及提示词](docs/illustration.md) · [模型图标授权说明](public/logos/LICENSE.txt) · [Inter](https://rsms.me/inter/) · [Lucide](https://lucide.dev/)


## 更新与归档

本地服务版进入站点及页面打开期间每 15 分钟请求一次 /api/catalog。服务端缓存 15 分钟，合并 [OpenRouter 模型目录](https://openrouter.ai/docs/api_reference/models) 中 15 个已适配来源在 2026 年 9 月以来录入的纯文本输出模型，过滤套餐变体与浮动别名。最新收录按目录时间排序。原型离线时使用内置快照。缺少来源或其他模态的版本需另行收录。来源消失不会触发退役。

运营方确认正式公告后，在数据库以管理员身份调用 public.retire，依次传入模型 ID、名称、UTC 截止日期和公告网址。归档取截止日零点之前每人最后一条仍有记录的评分，计算十分制原始均分并固定，避免后续全站先验变化影响它。无样本显示横线。已退役版本禁止新增或改分，个人删除仍然允许。示例采用 [Claude API 公告](https://platform.claude.com/docs/en/about-claude/model-deprecations)，不同平台退役时间可能不同。

/brand 可预览三款 SVG 标志，站点固定使用 A 版交互 H。标志构图参考 [Logo Design](https://www.skills.sh/zstvns/design-skills/logo-design) 与 [Canvas Design](https://github.com/anthropics/skills/blob/main/skills/canvas-design/SKILL.md) 的方法，未安装外部技能。分享按钮只包含页面链接、榜单场景和时间或对比版本，不包含授权参数和个人草稿。部署前本机地址仅在本机可用。

## 公开测试榜

[Epoch AI, Capabilities & benchmarking](https://epoch.ai/benchmarks/use-this-data) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。只抽取内部运行的 8 份 CSV，按版本与当前目录匹配，保留运行 ID、推理配置、日期和 mean_score。站内排名由 HumanBench 重新计算，缺测不计，原始值相同则并列。用户评分独立统计。不同推理预算和测试时间可能影响结果。

公开版每次同步都会重建测试数据。手动更新本地快照时，下载[数据包](https://epoch.ai/data/benchmark_data.zip)后执行 `python3 scripts/epoch.py /path/to/benchmark_data.zip`，检查版本匹配并执行 `npm test && npm run build`。同版本优先 max、xhigh、high、默认、medium、low、none，配置相同取最近一次。排除未映射变体，包括预发布版本。匹配规则在脚本内。
