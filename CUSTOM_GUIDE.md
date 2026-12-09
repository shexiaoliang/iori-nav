# 个人导航站后期自主修改与维护指南（CUSTOM_GUIDE）

本导航站基于 `jy02739244/iori-nav` 底座，采用 **Cloudflare 全家桶（Pages + D1 + KV + Workers AI）纯 Serverless 架构**，并将所有二次开发增强模块独立隔离在 `public/custom/` 目录中，便于日常维护与同步上游更新。

---

## 一、日常使用与后台管理（无需改代码）

- **主站地址**：`https://nav.789666888.xyz`
- **测试预览站（`dev` 分支）**：`https://dev-nav.sxl1314.dpdns.org`
- **后台管理入口**：`https://nav.789666888.xyz/admin`
  - 即使在后台设置里勾选了「隐藏后台入口图标」，仍可通过**双击页脚文字**或**连续点击 3 次站点标题/头像**平滑进入后台。
- **修改管理员账号密码**：
  - 打开 Cloudflare 控制台 → **存储和数据库** → **Workers KV** → 点进 `NAV_AUTH` → 修改 `admin_username` 和 `admin_password` 即可立即生效。

### 直接在 `/admin` 网页后台可完成的操作
1. **书签与分类管理**：新增/编辑/删除书签、拖拽排序、多级分类、设置**私密分类 / 私密书签**（未登录访客完全不可见）。
2. **批量导入浏览器书签**：后台点击「导入 → 上传文件」，直接上传 Chrome / Edge / Safari 导出的书签 `.html` 文件；也可使用「公共书签库」一键导入。
3. **AI 自动补全网站描述**：在后台点击 AI 补全即可调用已绑定的 Cloudflare Workers AI 自动生成简介。
4. **外观与布局**：开启左侧可折叠边栏（融合经典左侧分类布局）、开启站外搜索（Google / Baidu / GitHub）、设置 PC/手机列数、毛玻璃强度、壁纸与背景虚化。

---

## 二、一键开关增强功能（仅改 `public/custom/features.json`）

所有二次开发增强功能均由 [`public/custom/features.json`](public/custom/features.json) 统一控制，只需把对应模块的 `"enabled"` 改为 `true`（开启）或 `false`（关闭），推送到 GitHub 后 Cloudflare Pages 会自动重新部署：

| 配置节点 | 功能说明 | 常用可调参数 |
| :--- | :--- | :--- |
| `widgetBar` | 顶栏智能仪表盘（时钟、问候语、农历节气、天气、头像快捷入口、服务状态徽章） | `showClock`、`showGreeting`、`showLunar`、`showWeather`、`weatherCity`、`weatherAutoIp`、`avatar.linkUrl`、`statusBadge.enabled` |
| `viewMode` | 顶部视图一键切换（标准卡片 / APP 极简图标 / 紧凑高密度） | `defaultMode`（`"card"` / `"app"` / `"compact"`） |
| `themeEngine` | 高颜值主题皮肤面板 + `tweakcn` CSS/JSON 主题导入、导出与一键回退 | `defaultPreset`（`"default"` / `"minimal-white"` / `"deep-space"` / `"claude-warm"` / `"cyber-violet"` / `"forest-emerald"`） |
| `resilience` | 双击页脚 / 三击标题进后台 + 断网公开书签本地容灾快照（严格不缓存私密书签） | `doubleClickFooterAdmin`、`tripleClickLogoAdmin`、`enableOfflineCache` |
| `uxEnhance` | 图标三级兜底（主源 → Google → Xinac → 首字母 SVG）+ 快捷键（`/`、`Ctrl/Cmd+K`、`↑/↓/Enter`、`Esc`） | `iconFallback`、`keyboardShortcuts` |
| `pwa` | 手机“添加到主屏幕”与桌面端独立应用安装（仅缓存静态资源，严禁缓存后台与私密接口） | `enabled` |

---

## 三、双分支安全开发与同步上游更新

仓库采用双分支策略：
- **`dev` 分支**：开发与验证分支（自动部署到 `dev-nav.sxl1314.dpdns.org` 预览测试）。
- **`master` 分支**：生产主分支（自动部署到 `nav.789666888.xyz`）。

### 如何安全合并上游 `jy02739244/iori-nav` 更新
所有自研代码都隔离在 `public/custom/`，`public/index.html` 仅做了 4 行挂载，合并上游几乎无冲突：

```bash
# 1. 拉取上游最新代码
git fetch upstream

# 2. 先在 dev 分支合并上游更新并验证
git checkout dev
git merge upstream/master

# 3. 检查语法与测试
npm run check:syntax
npm test

# 4. 推送到 dev 预览站验收无误后，合并到 master 上线
git push origin dev
git checkout master
git merge dev
git push origin master
```

---

## 四、数据备份命令

可通过以下两种方式随时备份全部书签与分类数据：
1. **网页后台一键导出**：登录 `/admin` → 点击「导出」下载 JSON 备份文件（最简单）。
2. **命令行导出完整 D1 SQL 快照**：
   ```bash
   npx wrangler d1 export book --remote --output=backup-d1.sql
   ```

---

## 五、可选进阶加固与生态联动（纯 Cloudflare 免费额度）

1. **开启 Turnstile 登录人机验证**：
   - 在 Cloudflare 左侧进入 **Turnstile** → 添加站点（域名填 `nav.789666888.xyz` 和 `dev-nav.sxl1314.dpdns.org`）。
   - 将生成的 `Site Key` 和 `Secret Key` 填入 Pages 项目 `iori-nav` 的 **设置 → 变量和机密**（变量名 `TURNSTILE_SITE_KEY`、`TURNSTILE_SECRET_KEY`），重新部署即可。
2. **挂载 UptimeFlare 服务状态监控**：
   - 部署 UptimeFlare 后，将 `public/custom/features.json` 中 `widgetBar.statusBadge.enabled` 设为 `true`，填入 `url`（如 `https://status.789666888.xyz`）及状态接口即可在顶栏实时展示服务在线状态。
3. **整站加密（可选）**：
   - 如希望整个导航站完全不对外公开，可在 Cloudflare **Zero Trust → Access → Applications** 中为 `nav.789666888.xyz` 添加自托管应用策略（免费支持 50 用户，可用邮箱验证码或 GitHub 登录）。
