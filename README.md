# 外贸独立站 · Headless WordPress + Astro

- **项目**：成都帕尔菲商贸有限公司（出口主体）× 河北天赏橡塑制品有限公司（生产制造）
- **出品**：ECHO 5F TRADING · DIGITAL GROWTH · 5FGEO.COM · 15216015280
- **内容来源**：http://www.tianshangxs.com/（中文内贸站，已完成英文化重构与图片本地化）

## 目录结构

```
wp-headless/                 Headless WordPress 内容中台
├── docker-compose.yml       WordPress 6.7 + MariaDB 11.4
├── Dockerfile               WordPress + WP-CLI
├── .env.example             环境变量模板
├── mu-plugins/
│   └── echo5f-headless.php  自定义内容类型、多语言分类、WPGraphQL 字段、关闭前台
├── content-seed/            英文化种子数据（7 个 JSON）
└── scripts/
    ├── setup.sh             一键安装 WP + WPGraphQL + 导入种子
    ├── import-seed.php      WP-CLI 幂等导入（按 slug 更新）
    ├── build_seed.py        从源站口径生成英文种子
    └── collect_images.py    从源站抓取并本地化 56 张图片
frontend/                    Astro 静态前端（14 语种、无中文）
├── src/data/                构建时同步的种子副本（npm run sync:seed）
├── src/i18n/                语种定义与 UI 多语言字典
├── src/lib/wp.ts            WPGraphQL 数据层 + 种子回退
├── src/lib/seo.ts           canonical / hreflang / JSON-LD
├── src/pages/[lang]/        全站页面
└── public/                  本地化图片、_redirects、_headers
```

## 内容规模

| 类型 | 数量 | 说明 |
|---|---|---|
| 产品 | 33 | 建筑门窗 18 / 船舶 9 / 汽车 6，含材料、特性、应用、主图 |
| 行业方案 | 3 | 建筑门窗、船舶、汽车，含 FAQPage Schema |
| 工程案例 | 18 | 机场、剧院、车站、高校、商业与住宅项目 |
| 资讯文章 | 8 | 公司新闻 + 材质/选型/趋势类 SEO/GEO 内容 |
| 语种 | 14 | en / es / de / pt / fr / ar(RTL) / ru / ja / ko / it / tr / vi / id / th |
| 静态页面 | 700 | 含 14 组 hreflang、canonical、sitemap、JSON-LD |

## 本地开发

### 1. 启动 Headless WordPress（需 Docker）

```bash
cd wp-headless
cp .env.example .env      # 修改数据库与管理员密码
bash scripts/setup.sh
# WP Admin : http://localhost:8080/wp-admin/
# GraphQL  : http://localhost:8080/graphql
```

### 2. 启动 Astro 前端

```bash
cd frontend
npm install
npm run dev               # http://localhost:4321/en/
```

前端默认读取 `src/data/*.json`（保证无 Docker 环境也能稳定构建）。配置 `WP_GRAPHQL_URL` 后自动切换为从 WordPress 实时拉取：

```bash
WP_GRAPHQL_URL=http://localhost:8080/graphql npm run build
```

## 生产部署

### 方式 A：Cloudflare Pages（推荐，静态托管）

在 Cloudflare Pages → Create a project → **通过 Git URL 克隆公共仓库**，填入本仓库 HTTPS 地址，构建参数如下：

| 字段 | 值 |
|---|---|
| Production branch | `main` |
| Framework preset | Astro |
| Root directory | 留空 |
| Build command | `npm run build` |
| Build output directory | `frontend/dist` |
| Environment variable | `PUBLIC_SITE_URL=https://<正式域名>` |

根路径 `/` 由 `frontend/public/_redirects` 做 301 跳转至 `/en/`；缓存与安全响应头由 `frontend/public/_headers` 控制。若使用公共 Git URL 克隆方式，后续更新需在 Cloudflare 手动触发 Re-deploy；如改为 GitHub App 授权连接仓库，则每次 push 自动部署。

### 方式 B：自有域名与 ECS + Nginx

1. 准备域名与 ECS，配置 HTTPS 证书。
2. ECS 上运行 `wp-headless/docker-compose.yml`，仅开放 WP Admin 与 `/graphql` 给内网/构建机，不暴露前台。
3. 构建静态前端：
   ```bash
   cd frontend
   PUBLIC_SITE_URL=https://<正式域名> \
   WP_GRAPHQL_URL=https://<cms子域名>/graphql \
   WP_GRAPHQL_TOKEN=<WPGraphQL JWT，可选> \
   PUBLIC_INQUIRY_ENDPOINT=<询盘接收接口，可选> \
   npm run build
   ```
4. Nginx 指向 `frontend/dist`，配置 gzip/Brotli、缓存头、HTTPS 强制跳转；站点地图位于 `/sitemap-index.xml`。
5. 在 Google Search Console 提交站点地图，按月度 SEO/GEO 计划持续发布内容。

> 注意：`PUBLIC_SITE_URL` 默认 `https://example.com`，正式上线前必须替换为实际域名，否则 canonical、hreflang 与 sitemap 会指向示例域名。

## 上线前需确认的占位项

| 占位字段 | 位置 | 说明 |
|---|---|---|
| 公司英文名称 | `wp-headless/content-seed/site.json` → `brand.exporter` | 当前暂用 `Chengdu Paerfei Trading Co., Ltd.`，请与注册资料核对 |
| 出口邮箱 `PLACEHOLDER_EXPORT_EMAIL` | `site.json` → `contact.exportEmail` | 询盘接收邮箱，可改用 `PUBLIC_INQUIRY_ENDPOINT` |
| WhatsApp / 电话 / 联系人 / 办公地址 | `site.json` → `contact.*` | 前台当前显示 `TO BE CONFIRMED`，避免误发 |
| 域名与服务器 | `astro.config.mjs` → `PUBLIC_SITE_URL` | 默认 `https://example.com`，上线前必须替换 |
| 杜邦原料声明与 CE/RoHS 证书文件 | `content-seed/pages.json` | 源站文案已英文化，正式发布前请提供可公示证明 |
| 英文公司名称与资质展示口径 | `site.json` / `pages.json` | 需与海关/外汇账户资料一致 |

## 后续内容运营与扩展

- **首期**：站点框架、HTTPS、Meta/Alt、Schema、Google 收录基础已就绪。
- **持续更新**：每月内容直接新增至 `news.json`（或 WP 后台 `ts_news`），`npm run build` 后自动更新全部 14 语种的 hreflang、sitemap 与 Article Schema。
- **产品/行业页扩展**：在 WP 后台新增 `ts_product` / `ts_industry` 并指定 `ts_locale=en`，构建时自动纳入。

## 已知限制

- 本地环境无 Docker / PHP，已校验 PHP 源文件语法结构与 Compose/导入脚本逻辑，但 WP 容器未在本机实跑；首次执行 `setup.sh` 时建议检查容器日志。
- 14 个语种的**导航、按钮、表单、页脚等 UI 文案**已完整翻译；**产品/文章正文**当前以英文为准，WP 多语言分类 `ts_locale` 已就绪，后续可按市场逐语种填充，未填充页面保持英文内容以避免机翻质量风险。
- 询盘表单在未配置 `PUBLIC_INQUIRY_ENDPOINT` 时生成邮件草稿（`mailto:`），需确认出口邮箱后启用。
