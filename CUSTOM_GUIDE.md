# 个人导航站后期自主修改与维护指南（CUSTOM_GUIDE）

本导航站（**She's Atlas**）基于 `jy02739244/iori-nav` 底座，采用 **Cloudflare 全家桶（Pages + Workers + D1 + KV + R2 + Workers AI + WAF + UptimeFlare）纯 Serverless 架构**，并将所有二次开发增强模块独立隔离在 `public/custom/` 目录中，便于日常维护、多机协同与同步上游更新。

---

## 一、全部访问入口与日常后台管理（无需改代码）

| 用途 | 访问地址 | 说明 |
| :--- | :--- | :--- |
| **导航主站（生产）** | `https://nav.789666888.xyz` | 对接 `master` 分支，日常使用入口 |
| **测试预览站（开发）** | `https://dev-nav.sxl1314.dpdns.org` | 对接 `dev` 分支，改代码后先在此预览验收 |
| **后台管理入口** | `https://nav.789666888.xyz/admin` | 书签、分类、外观、导入导出与缓存刷新 |
| **服务监控大屏** | `https://status.789666888.xyz` | UptimeFlare 每分钟巡检（`/api/data` 联动顶栏绿点） |
| **R2 专属图床** | `https://img.789666888.xyz` | 存放自定义图片/壁纸（已配 WAF 防盗链 + 8GB 告警） |

- **隐藏后台图标后的暗门入口**：在首页**双击页脚文字**或**连续点击 3 次站点标题/头像**即可平滑跳转 `/admin`。
- **修改管理员账号密码**：打开 Cloudflare 控制台 → **存储和数据库 → Workers KV → `NAV_AUTH`** → 修改 `admin_username` 和 `admin_password` 即可立即生效。

### 直接在 `/admin` 网页后台可完成的操作
1. **书签与分类管理**：新增/编辑/删除书签、拖拽排序、多级分类（点击一级分类自动汇总展示下属所有子分类书签）、设置**私密分类 / 私密书签**（未登录访客完全不可见）。
2. **批量导入与导出**：后台「导入 → 上传文件」支持浏览器导出的 `.html` 书签或 `.json` 备份；「导出」可一键下载完整 JSON 备份。
3. **AI 自动补全网站描述**：调用已绑定的 Cloudflare Workers AI 自动生成书签简介。
4. **外观、壁纸与缓存**：站名/副标题/页脚、站外搜索、隐藏后台图标、高清壁纸与毛玻璃强度；**每次修改设置或代码上线后，记得点「刷新缓存」清空 KV 中的旧首页 HTML 缓存**。

---

## 二、前台直接可用的交互功能与快捷键（免登录）

- **右上角三功能按钮**：
  - **视图切换**：标准毛玻璃卡片 / APP 52×52 方正图标 / 紧凑高密度视图（本地记忆）。
  - **主题皮肤面板**：6 套精选预设（默认 / 极简白 / 深空蓝 / Claude 暖米 / 赛博紫灰 / 森林墨绿）+ `tweakcn` CSS/JSON 安全导入、导出、一键回退与恢复默认。
  - **壁纸图库面板**：4 大类（唯美人像 / 绝美风景 / 赛博星空 / 极简美学）24 张高清壁纸 + 0~12px 背景虚化滑块 + 随机换图 + 自定义壁纸 URL。
- **键盘快捷键**：`/` 或 `Ctrl+K`（Mac 为 `Cmd+K`）聚焦搜索，`↑`/`↓`/`Enter` 选定打开，`Esc` 关闭弹窗或清空搜索。
- **顶栏仪表盘 & 特效宠物**：实时时钟、问候语、农历与节气、天气、UptimeFlare 实时绿点徽章、12 秒随机流光签名（点击可切换）、星空微粒特效、左下角互动小新宠物（点击蹦跳弹出台词，悬停 `×` 可本会话隐藏）。

---

## 三、一键开关增强功能（仅改 `public/custom/features.json`）

所有二次开发增强功能均由 [`public/custom/features.json`](public/custom/features.json) 统一控制，将对应模块的 `"enabled"` 改为 `true`（开启）或 `false`（关闭），推送到 GitHub 后 Cloudflare Pages 会自动重新部署：

| 配置节点 | 功能说明 | 常用可调参数 |
| :--- | :--- | :--- |
| `widgetBar` | 顶栏智能仪表盘（时钟、问候语、农历节气、天气、头像徽章、UptimeFlare 实时绿点） | `showClock`、`showGreeting`、`showLunar`、`showWeather`、`weatherCity`、`weatherAutoIp`、`avatar`、`statusBadge` |
| `viewMode` | 右上角三视图一键切换（标准卡片 / APP 图标 / 紧凑视图） | `defaultMode`（`"card"` / `"app"` / `"compact"`） |
| `themeEngine` | 6 套精选主题 + `tweakcn` CSS/JSON 导入、导出与恢复默认 | `defaultPreset` |
| `wallpaperGallery` | 4 大类 24 张高清壁纸图库 + 虚化滑块 + 自定义 URL | `enabled` |
| `resilience` | 双击页脚 / 三击标题进后台 + 断网公开书签本地容灾快照（严格不缓存私密书签） | `doubleClickFooterAdmin`、`tripleClickLogoAdmin`、`enableOfflineCache`、`cacheMaxAgeHours` |
| `uxEnhance` | 懒加载图标多源兜底（降级至双色渐变 SVG）+ 快捷键 + 单行滚动分类栏防裁切 + 悬停长标题无缝循环跑马灯 | `iconFallback`、`keyboardShortcuts` |
| `effects` | 12 秒随机流光个性签名 + 轻量级飘浮星空微粒与点击星光特效 | `enabled` |
| `pet` | 左下角动态高清卡通互动宠物 | `enabled` |
| `pwa` | 跨端 PWA 独立应用安装（`features.json` 网络优先，严禁缓存 `/admin`、`/api/` 与动态 HTML） | `enabled` |

---

## 四、多机双向协同与双分支安全开发

### 1. 在任意电脑开工前（拉取另一台电脑的最新改动）
```powershell
# 同步导航站主仓库
cd "<WORKSPACE_DIR>\iori-nav"
git fetch --all --tags
git checkout dev
git pull --rebase origin dev

# 同步监控大屏仓库
cd "<WORKSPACE_DIR>\UptimeFlare"
git fetch --all --tags
git pull --rebase origin main

# 同步私有维护蓝图仓库
cd "<WORKSPACE_DIR>\personal-nav-playbook"
git fetch --all --tags
git pull --rebase origin main
```

### 2. 双分支发布（先 `dev` 预览验收，再合 `master` 上线）
```powershell
cd "<WORKSPACE_DIR>\iori-nav"
npm.cmd run check:syntax
git add .
git -c core.hooksPath=.git/no-hooks commit -m "简明中文提交说明"
git push origin dev

# 在 https://dev-nav.sxl1314.dpdns.org 预览无误后合并到 master：
git -c core.hooksPath=.git/no-hooks checkout master
git pull --rebase origin master
git -c core.hooksPath=.git/no-hooks merge dev
git push origin master
git -c core.hooksPath=.git/no-hooks checkout dev
```
*(若修改了 `public/js/*`、`public/css/*` 或 `public/custom/*` 静态资源，务必同步递增 `public/index.html` / `loader.js` 的 `?v=` 版本号与 `public/sw.js` 的 `CACHE_NAME`，上线后在 `/admin` 点击「刷新缓存」。)*

### 3. 安全合并上游 `jy02739244/iori-nav` 更新
```powershell
git fetch upstream
git checkout dev
git merge upstream/master
npm.cmd run check:syntax
```
在 `dev` 预览站验证通过后再按上面步骤合并推送至 `master`。

---

## 五、数据备份与可选加固

1. **书签数据备份**：
   - 网页后台 `/admin` → 点击「导出」下载 JSON 备份（最快捷）。
   - 命令行导出 D1 完整 SQL：`npx wrangler d1 export book --remote --output=backup-d1.sql`。
2. **可选安全加固（按需开启）**：
   - **Turnstile 登录人机验证**：在 Cloudflare 控制台创建 Turnstile 站点，将 `TURNSTILE_SITE_KEY`、`TURNSTILE_SECRET_KEY` 填入 Pages 环境变量后重部署。
   - **Zero Trust 整站加密**：在 Cloudflare **Zero Trust → Access → Applications** 为 `nav.789666888.xyz` 添加自托管策略（免费 50 用户）。
