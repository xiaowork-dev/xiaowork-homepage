# XiaoWork Homepage

个人作品展示站，使用 Nuxt 预渲染前台、Vue 管理端和 Go / SQLite API。V1.1 系列在 `feat/v1.1-admin-p6a` 维护，生产站点为 `https://xiaoworks.com`。`main` 仍是 V1.0，不能用它更新 V1.1 实例。

## V1.1.2 · 2026-12-13

- 从前台页脚进入[管理后台](https://xiaoworks.com/admin/)，登录后可[添加网站](https://xiaoworks.com/admin/projects?new=website)、[修改项目和网址](https://xiaoworks.com/admin/projects)或[修改首页内容](https://xiaoworks.com/admin/settings)。手机上可直接看到编辑按钮。
- 新建网站默认隐藏，保存仅更新草稿。发布须独立授权并先预览，再核对全站变化。详见[后台操作说明](docs/V1.1-ADMIN-USAGE.md)。

## V1.1.1 · 2026-12-13

- 首页与项目列表支持本机收藏，按收藏、分类、关键词组合筛选；分类数字随筛选变化。三个内置项目使用原创主题插画，不冒充项目截图。
- OpenResty 拓扑中的常驻服务随 Docker 恢复。备份先检查真实回环入口，结束时仅恢复写入者并复查管理 API，避免备份重建网关。
- 保持 schema 3 和后台发布授权边界。已有实例参见[增量更新与备份](docs/V1.1-PRODUCTION-LAUNCH.md)，首次上线过程见[上线记录](docs/deliveries/20261109-v11-launch-readiness.md)。

## 文档索引

- [P6-C 交付](docs/deliveries/P6C-delivery.md)、[当前进度](docs/PROGRESS.md)、[后台操作说明](docs/V1.1-ADMIN-USAGE.md)
- [P6-D 交付与验收边界](docs/deliveries/P6D-delivery.md)、[本地发布与恢复](docs/V1.1-PUBLISH-OPERATIONS.md)、[故障矩阵](docs/P6D-FAULT-TESTS.md)
- [架构](docs/architecture/V1.1-ARCHITECTURE.md)、[数据库](docs/architecture/V1.1-DATABASE.md)、[API 安全设计](docs/architecture/V1.1-API-SECURITY.md)、[发布设计](docs/architecture/V1.1-PUBLISHING.md)
- [实际 API 使用说明与 P6-C 接口](docs/V1.1-API-USAGE.md)、[迁移](docs/V1.1-DATA-MIGRATIONS.md)、[图片](docs/V1.1-MEDIA.md)、[安全验收](docs/P6B-SECURITY-TESTS.md)
- [P6-E 交付与剩余门槛](docs/deliveries/P6E-delivery.md)、[真实故障矩阵](docs/P6E-FAULT-TESTS.md)、[备份恢复](docs/V1.1-BACKUP-RESTORE.md)
- [V1.1 正式拓扑方案](docs/V1.1-PRODUCTION-PLAN.md)、[独立更新与代码回退](docs/V1.1-RELEASE-OPERATIONS.md)、[安全验收清单](docs/V1.1-SECURITY-ACCEPTANCE.md)、[生产发布清单](docs/V1.1-PRODUCTION-CHECKLIST.md)
- [最终六角色发行身份](docs/P6E-FINAL-RELEASE.md)、[跨源码验收](docs/P6E-CROSS-SOURCE-ACCEPTANCE.md)、[残留链接修复](docs/V1.1-CURRENT-REPAIR.md)、[异地备份与告警方案](docs/V1.1-BACKUP-OPERATIONS.md)

## V1.1 隔离开发环境

仅在确认是全新空控制卷的首次启动时执行以下两条命令。已有控制卷不得重新初始化，见[维护协议](docs/V1.1-RELEASE-OPERATIONS.md)。

```bash
docker build -f backend/maintenance.Dockerfile -t xiaowork-homepage-maintenance:p6e-dev .
docker compose -f compose.admin-dev.yaml run --rm --no-deps control-init
```

```bash
docker compose -f compose.admin-dev.yaml up -d --build --wait --wait-timeout 120
docker compose -f compose.admin-dev.yaml exec -it api /homepage-api init-admin
docker compose -f compose.admin-dev.yaml exec -T api /homepage-api import-v1
```

初始化命令通过真实 TTY 隐藏读取自选密码，不接受密码参数、环境变量、管道或默认密码。HTTP 前台入口 `http://127.0.0.1:3210`，后台入口为可信本地 HTTPS `https://localhost:3443/admin/`，API 为同源 `/api/admin/v1`。先信任本项目公开开发 CA，再通过浏览器登录；HTTP 不能创建会话。认证、CSRF 和登录限速真实运行，写入携带表单原始 `If-Match` 版本；409 会保留输入并要求明确核对。公开站 origin 固定为 `https://xiaoworks.com`，不会由表单修改。

只有 gateway 绑定本机回环端口。API、SQLite、上传、session secret 和本地 TLS 使用独立隔离网络/持久卷，不复用生产数据。启动前检查端口和 control 网段冲突；先导出公开开发 CA，客户端显式信任后执行 HTTPS 验收，不能关闭证书校验。完整步骤、模块网络问题和保留卷重建见 [开发说明](docs/V1.1-DEVELOPMENT.md)。停止使用 `docker compose -f compose.admin-dev.yaml down`，不要添加 `-v`。不要使用 V1.0 的发布脚本部署本分支。

独立后台源码在 `admin/`，不引入大型 UI 框架。使用 `npm --prefix admin ci` 安装；`npm run admin:check`、`npm run admin:test`、`npm run admin:build` 执行规范、类型、测试与构建，`npm --prefix admin run format:check` 检查格式。真实 HTTPS 浏览器测试使用 `npm run admin:e2e`，需先准备专用测试镜像，详见 [开发说明](docs/V1.1-DEVELOPMENT.md)。所有验收账号和数据仅存在独立本地测试卷，不能用于生产。

## V1.1 运维与验收边界

V1.1 使用六个受审镜像、schema3 和独立 `.v11-deploy/` 状态；新脚本为 `scripts/v11-deploy.sh`、`v11-update.sh`、`v11-rollback.sh`，不会使用 V1.0 的 `.env/.deploy`。运行前需要已验收完整 Git SHA、六个实际镜像 ID、空闲回环端口/私网及备份位置。命令和参数见上方运维说明。正式 OpenResty 拓扑只提供回环网关，不公开 API/Worker；后台发布默认关闭，必须另行授权。

备份通过停止本站写入者、SQLite `VACUUM INTO`、schema/引用/逐文件哈希校验形成独立 bundle。实际在全新卷中恢复后重新登录，草稿、图片、历史、公开三页和 SEO 保留；旧 Session 失效。备份含密码哈希和会话材料，禁止进入 Git 或公开目录，应另行加密离线保管。内容恢复、代码镜像回退与数据库灾难恢复是不同操作。

上传限制为原图10 MiB、multipart11 MiB、8192单边/2500万像素、重编码派生图16 MiB；单快照媒体总量256 MiB。发布页显示图片/数据库/发布目录容量；余量少于512 MiB或2%、无法核实余量时拒绝新任务，少于1 GiB或10%警告。没有自动物理GC或总磁盘配额，历史成功资源继续保留。

跨 schema 更新或降级需要独立迁移方案。维护失败时保留现场和锁，不能重设控制卷或强行解锁。早期 P5/P6 的开发限制和测试数据只描述对应提交，不代表当前生产状态。

## 本地运行

要求 Node.js **24.x（至少 24.15.0）**、npm **11.x**；本阶段使用 Node 24.22.1 / npm 11.19.1。

```bash
cd xiaowork-homepage
npm ci
npm run dev
```

打开 `http://127.0.0.1:3100`。如果终端已经位于项目根目录，省略 `cd`。端口冲突时可执行 `npm run dev -- --port 3101`。

| 命令                                     | 用途                                              |
| ---------------------------------------- | ------------------------------------------------- |
| `npm run dev`                            | 本地开发与热更新，默认仅绑定回环地址              |
| `npm run check`                          | ESLint（零警告）、Prettier、TypeScript 检查       |
| `npm test`                               | 搜索/分类组合、排序、查询边界与 SEO origin 测试   |
| `npm run smoke -- http://127.0.0.1:3100` | 服务启动后检查路由、资源、重定向、健康接口和 404  |
| `npm run lint:fix`                       | 自动修复可修复的代码问题                          |
| `npm run format`                         | 格式化工程文件；原始 P0 资料已排除                |
| `npm run build`                          | Nuxt 生产构建，用于检查框架构建能力               |
| `npm run generate`                       | 预渲染网站到 `.output/public`，正式容器采用此产物 |
| `npm run preview -- --port 3100`         | 生成或构建后启动本地预览                          |

`npm run catalog:e2e` 直接在一次性 Chrome 上下文中测试生成的静态文件，无需启动服务器。先运行 `npm --prefix admin ci` 和 `npm run generate`；默认使用本机 Chrome，也可以设置 `CHROME_PATH` 指向浏览器可执行文件。

## 当前可用功能

- `/`：紫色渐变与网格 Hero、品牌介绍、技术标签、GitHub 源码入口与精选项目卡片。
- 首页项目布局：手机单列、768–1199px 双列、1200px 起三列；暖白浅色与紫黑深色主题。
- `/projects`：所有项目、分类计数、关键词搜索、推荐/精选/名称排序、空状态与重置；筛选条件保存到 URL，支持刷新、分享和浏览器返回。搜索按 Enter 或按钮提交，Esc 清空。收藏保存在当前浏览器，分享筛选链接不会传递收藏列表。
- `/about`：品牌与开发者介绍、技术方向、项目开发原则与已确认的 GitHub 本站源码入口；个人履历、其他联系方式和可选简历由配置补充。
- 响应式导航、深色/浅色切换、本地偏好持久化、键盘焦点和减少动效支持。
- `/health.json`：提供服务名、健康状态及静态产物版本。
- 每页独立标题、描述、Open Graph / Twitter 元信息；`/robots.txt`。确认域名后生成 canonical、绝对分享图地址和 `/sitemap.xml`。

首次访问固定采用已确认的深紫设计；用户切换后通过 `xiaowork-theme` 保存。HTML 头部同步加载本地 `theme-init.js`，在页面绘制前恢复偏好。存储不可用时主题仍能在当前页面切换。

## 技术与目录

V1.0 使用 Nuxt 4 + Vue 3 + TypeScript + Tailwind CSS 4。V1.1 草稿仍与访客隔离；显式启用的本地发布通过不可变快照重新生成全站 HTML、客户端数据、SEO 和版本资源，无快照构建继续读取原 TS 配置。直接依赖使用精确版本，完整依赖树由 `package-lock.json` 固定；TypeScript 采用 Nuxt 本版本自身使用的 6.0.3 基线。

```text
app/
  app.vue                 # Nuxt 页面入口
  assets/css/main.css     # 深浅色设计令牌与通用样式
  components/             # 导航、页脚、主题按钮、标签、项目卡片
  composables/            # 主题状态、持久化与每页 SEO
  data/projects.ts        # 项目配置与展示排序
  data/project-covers.ts  # 各项目独立封面注册表
  data/site.ts            # Hero 文案、技术方向与已确认的本站 GitHub 地址
  data/about.ts           # 关于介绍、技术方向、开发原则、公开联系与可选简历
  layouts/default.vue     # 共用页面布局
  pages/                  # /、/projects、/about
  types/project.ts        # 项目类型与受约束的状态/分类
shared/seo.ts             # 页面元信息与正式域名校验
server/routes/            # robots / sitemap，生成时输出为静态文件
public/                   # 独立项目封面、品牌分享图、主题初始化、健康检查
deploy/                   # Nginx 配置及脚本公共逻辑
docs/                     # 进度、阶段交付、部署说明
```

新增项目时，在 `app/data/projects.ts` 添加符合 `Project` 类型的对象，并把封面放到 `public/images/projects/<slug>/`。按 `order` 排序，`featured` 控制首页展示，首页最多六项。分类计数与筛选自动更新，无需修改页面组件。封面支持可选 AVIF/WebP 变体、固定比例、懒加载与两层失败后备。`demoUrl` 和 `repositoryUrl` 缺省时不渲染外链；只有确认可用的 HTTPS 地址才可以填写。详见 [内容配置指南](docs/CONTENT.md) 与 [封面替换步骤](public/images/projects/README.md)。

Blog、Nav、ERP 的项目名称与展示定位已接入；真实技术栈、具体状态、截图和地址尚未确认。用户明确这些站点仍在修复或开发，素材后续提供。封面沿用明确标注 PLACEHOLDER 的资源；状态采用 `unconfirmed`，显示“资料待确认”。技术栈为空时显示“技术栈待确认”，没有地址时显示不可交互的“入口待确认”。封面类型、项目状态、精选标记各自独立，不能由是否有截图推断是否上线。首页、页脚和关于页 GitHub 均指向已确认的本站代码仓库，并非其他项目源码或个人联系方式。Git 提交邮箱不会自动公开到关于页。

## 域名与 SEO

正式主站已确认为 `https://xiaoworks.com`，不使用 www。生产部署 `.env` 必须填写 `NUXT_PUBLIC_SITE_URL=https://xiaoworks.com`，并重新构建镜像。仓库 `.env.example` 继续保留空值作为安全的本地默认值；空值模式不输出 canonical、`og:url` 或绝对分享图地址，robots 不声明 sitemap，`/sitemap.xml` 返回 404。

确认域名后，在本地 `.env` 或构建环境填写 `NUXT_PUBLIC_SITE_URL`（HTTPS 的完整 origin，无路径、查询、账号或密码）。然后重新执行 `npm run generate`，或用新版本标签构建 Docker 镜像。Docker Compose 会把它作为 build arg 传入；静态 Nginx 容器启动时修改环境变量不会改写已生成网页。同机调试允许 HTTP 的 localhost / 127.0.0.1 / [::1] origin。

`shared/seo.ts` 集中维护三个页面的标题、描述与路径；分享图为本地自有品牌图 `public/images/social/xiaowork-share.png`（1200×630），不作为项目截图。配置域名后，sitemap 包含三个页面，robots 自动声明其位置。

```bash
# 无域名模式的 HTTP + SEO 验证
npm run smoke -- http://127.0.0.1:3100
# 配置域名的产物：第三个参数传入该产物的实际构建 origin
npm run smoke -- <本地服务地址> <构建时配置的正式origin>
```

## Docker 部署

V1.1 的静态前台使用非 root Nginx，宿主使用 Node.js 24 和 Docker Compose 管理整组镜像。已有实例使用 [V1.1 更新和回退流程](docs/V1.1-RELEASE-OPERATIONS.md)，按正式域名构建前台并核对六个镜像的源码身份。根目录的 `deploy.sh`、`update.sh`、`rollback.sh`、`release.sh` 及[旧部署指南](docs/DEPLOYMENT.md)仅用于 V1.0。

## 开发与交付约定

- [原始设计规范](XiaoWork_Homepage_V1_Design_Spec.md)、[P0 交付](XiaoWork_Homepage_P0_Delivery.md) 和原始 PNG 保留原样。
- [项目最新进度](docs/PROGRESS.md)、[P1 交付](docs/deliveries/P1-delivery.md)、[P2 交付及截图](docs/deliveries/P2-delivery.md) 与 [P3 交付](docs/deliveries/P3-delivery.md) 记录实际完成与验证范围。
- P2～P4 已验收；[P4 交付](docs/deliveries/P4-delivery.md)、[P5-A 交付](docs/deliveries/P5A-delivery.md) 和 [P5-B 部署预检](docs/deliveries/P5B-preflight.md) 保留各阶段的历史范围，不代表本次生产验收。[上线资料](docs/P5-CONTENT-CHECKLIST.md)、[部署方案](docs/P5-DEPLOYMENT-PLAN.md) 和 [发布门槛](docs/P5-RELEASE-CHECKLIST.md) 已同步当前 OpenResty 方案。
- V1.0 发布使用 `main`，V1.1 先使用独立功能分支，测试后再按正常合并流程进入 main；远端为 `xiaowork-dev/xiaowork-homepage`。每个验证通过的阶段自动提交并推送，不强推。不要把 `.env`、密钥、数据库、上传、备份、依赖或构建产物提交到 Git。
- 正式域名已确认；各项目地址、真实截图与更多联系方式仍待补，用户允许首版明确占位。V1.0 仍通过配置及重新构建更新内容；V1.1 后台与发布机制按 P6-B～P6-E 分步实现。

## 历史依赖审计（不代表新发行的扫描结果）

历史生产基线：2026-10-26 的 P5 审计报告 7 个 high 依赖条目，根因是 Nuxt → Nitro → listhen → node-forge 1.4.0 的 `GHSA-86w9-cpqp-85rv`；当时未发现兼容修复，未强制升级或降级 Nuxt。证据保留于 `docs/evidence/P5-production-npm-audit.json`、`P5-production-advisory.json` 和 `P5-production-registry.json`。

P6-E 本地分支：保留 P6-D 的 node-forge 1.4.1 兼容修复，官方 npm gitHead、版本 tag 和 lock integrity 已重新核对。2026-10-28 P6-E 根审计为 **7 low / 0 high / 0 critical**，来自 deepmerge 4.3.1 构建链；admin 为0。未采用强制不兼容升级。node-forge 旧公告仍未登记 first_patched_version，影响范围为 <=1.4.0，不能将当前审计结果等同完整安全认证。[npm审计](docs/evidence/P6E-npm-audit.json)、[来源](docs/evidence/P6E-node-forge-source.json)。

最终六角色Scout均0high/critical/medium，仍保留Worker deepmerge low、四个Alpine角色musl未定级和API/维护镜像openpgp未定级。musl实际3.24.3/r3，官方分支的同一安全补丁证实r3/r6为分支修复号差异，原报告不抑制。去符号Go二进制扫描退出3/0/3；精确冻结Linux源码扫描exit0，无openpgp导入，但`GO-2026-5932`模块告警仍无修复。根7low/admin0、node-forge1.4.1与精确官方integrity一致。复核日期2026-10-28，[最终风险处置](docs/evidence/P6E-final-risk-disposition.json)、[安全验收](docs/V1.1-SECURITY-ACCEPTANCE.md)。固定依赖、离线Worker和权限限制缩小攻击面，不能替代正式环境验收或用户风险确认。

## 性能复测

使用独立静态容器，在本机 Chrome 上运行 `npm exec --yes --package=lighthouse@13.5.0 -- lighthouse <本地URL> --chrome-flags="--headless=new --disable-extensions" --output=json --output-path=<报告路径>`。默认手机、模拟网络/CPU；桌面增加 `--preset=desktop`。每组建议三次，避免与构建同时运行。不要对开发热更新服务评分。P4 原始报告与中位数比较在 `docs/evidence/P4-*`，可运行 `node scripts/performance-summary.mjs` 重新汇总现存报告和生成资源体积。

Lighthouse 的 TBT 不能替代真实用户 INP。域名和真实访问数据尚缺时，INP/CrUX 为上线后待测。系统字体没有远程字体请求；主题恢复脚本保留同步加载以避免错误主题闪烁。静态容器提供 gzip、哈希资源一年缓存、图片一天缓存和页面重新验证，部署与缓存失效规则见部署指南。

P6-E 最终组六次Lighthouse13.6.0复测：首页手机performance87/99/93，中位93，LCP中位1111.716ms、CLS0、TBT中位321.22435ms；项目92、关于99、首页桌面100。六次accessibility/best-practices/SEO均100，CPU校准与资源链警告保留。数据来自本机模拟限速和合成验收内容，没有可比前后基线，也未测真实用户INP。[最终报告](docs/evidence/P6E-final-performance-summary.json)。最终组Firefox/WebKit完整管理、Safari、真实手机与完整渗透未验收，历史结果不扩大为最终组通过。
