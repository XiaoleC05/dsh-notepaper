# dsh-notepaper

> 侧边栏便签插件 · DeepSeek Harness (DSH) · 桌面便签

在 DSH 侧边栏里放一叠便签：随手记录、着色、置顶和搜索，自动保存到本机。

> 当前版本 `0.2.0`，兼容 DSH `0.4.0-rc.1`（`engines.dsh: ^0.4.0-rc.1`，同时接受正式 `0.4.0` 与后续 `0.4.x`）；DSH `0.3.0-rc.5` 请继续使用已发布的 `v0.1.1`。

[![CI](https://github.com/XiaoleC05/dsh-notepaper/actions/workflows/ci.yml/badge.svg)](https://github.com/XiaoleC05/dsh-notepaper/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-5645d4.svg)](LICENSE)
![DSH](https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-0a1530)

## 界面预览

![便签桌面界面预览](docs/preview.png)

> 上图由本地测试台（真实 Chrome + 真实客户端代码 + 真实宿主 API）在 0.1.0 时期渲染，用于检查布局与交互；不是 DSH 桌面窗口的截图。0.2.0 未重新生成界面截图，也未在真实 DSH 桌面/浏览器窗口中做客户端 UI 点验（见「兼容性」）。

## 功能

- **侧边栏入口**：在 DSH 的侧栏面板列表中显示「便签」图标，点击即可打开便签桌面。
- **便签编辑**：标题、正文、7 种便签纸颜色、置顶；650ms 防抖自动保存，并显示保存中、已保存、未保存和失败重试状态。
- **整理与查找**：按标题或正文即时搜索，按颜色筛选；置顶便签优先，其余按最近编辑时间排序。
- **不留下空便签**：尚未成功保存过、未填写内容、未改颜色也未置顶的新便签，在关闭或切换面板时会被丢弃；已经保存过的便签即使清空也会保留，用删除按钮处理。
- **保存失败可恢复**：保存失败时卡片显示「未保存」，改动同时写入浏览器草稿缓存 `notepaper:unsaved:v1`；切换面板或刷新后会以「未保存」状态恢复，重试成功后自动清理。
- **本地持久化**：保存在 `<DSH_HOME>/storages/notepaper/notes.json`，原子写入。整个文件无法解析时，会改名为 `notes.json.corrupt-<时间戳>-<随机>` 并从空桌面开始；仅个别条目无效或重复时，会保留合法便签，并用同样的备份保留原文件。
- **认真对待隐私**：便签只在本机读写，不发送到任何网络位置；读取和修改接口仅允许工作区所有者调用，并校验同源 POST。
- **双语文案**：界面随 DSH 语言在简体中文 / English 之间切换；外围界面跟随 DSH 的明暗主题，便签纸和头图使用固定的糖果色与深海军蓝。
- **无第三方运行时依赖**：宿主只依赖 Node 内置模块，浏览器端只使用 DSH 注入的 React。
- **可访问性**：编辑器和删除确认提供焦点约束与焦点恢复，`Esc` 关闭，`⌘/Ctrl + Enter` 完成；支持 `prefers-reduced-motion`。

界面设计说明见 [docs/DESIGN.md](docs/DESIGN.md)。

## 安装

适用 DSH `^0.4.0-rc.1`（目标基线 `0.4.0-rc.1`，同时接受正式 `0.4.0` 及后续 `0.4.x`；已在 `0.4.0-rc.1` 上完成宿主侧真实集成验证与模块/主题契约核对，见下文「兼容性」），需要 DSH 的 Web/桌面界面及其 `webServer` 服务。仍在使用 DSH `0.3.0-rc.5` 的用户请安装已发布的 `v0.1.1`。

### 从 GitHub Release 安装（推荐）

1. 打开本仓库的 [Releases](https://github.com/XiaoleC05/dsh-notepaper/releases)，下载最新的 `dsh-notepaper-<版本>.tgz`。
2. 在 DSH 中打开「插件 → 添加插件」，选择该 `.tgz` 文件并按界面提示安装。
3. 在插件列表里启用 **便签**（Notepaper）。
4. 刷新页面后，左侧边栏的面板列表会出现「便签」图标。

当前版本 `0.2.0` 对应 Release tag `v0.2.0` 与资产 `dsh-notepaper-0.2.0.tgz`。

### 从源码安装（开发时）

```powershell
git clone https://github.com/XiaoleC05/dsh-notepaper.git
cd dsh-notepaper
npm test
```

然后在 DSH 的「插件 → 添加插件」中选择本仓库目录；如果界面只接受打包文件，先执行 `npm pack`，再安装生成的 `dsh-notepaper-<版本>.tgz`。

在启用了 HMR 的 profile 中，安装后会热生效；如果 DSH 提示需要重启，按界面提示处理。

## 使用

1. 点击侧边栏的「便签」图标。
2. 点击 **新建便签**，或点击任意一张便签。
3. 输入标题和正文，选择颜色，需要时点击 **置顶**。右上角的保存状态会变为「已保存」。
4. 点击 **完成** 或按 `Esc` 关闭编辑器；也可以按 `⌘/Ctrl + Enter`。
5. 删除便签时会出现一次内联确认，避免误删。

便签数据保存在本机：

- Windows：`%DSH_HOME%\storages\notepaper\notes.json`
- macOS / Linux：`$DSH_HOME/storages/notepaper/notes.json`
- 如果未设置 `DSH_HOME`，则回退到 `~/.dsh/storages/notepaper/notes.json`

要做备份，复制这个 JSON 文件即可。

保存失败时，未保存的改动还会暂存在浏览器的 `notepaper:unsaved:v1` 草稿缓存中；下次加载会以「未保存」标记合并到列表，保存成功后自动清除。这个缓存与便签 JSON 文件都只存在本机。

## 兼容性

- 目标基线为 DSH `0.4.0-rc.1`：`manifest.engines.dsh` 声明为 `^0.4.0-rc.1`，同时接受 `0.4.0-rc.1`、正式 `0.4.0` 及后续 `0.4.x`；`engines.node` 保持 `>=22`。DSH `0.3.0-rc.5` 基线版本请继续使用已发布的 `v0.1.1`。此前误发的 `0.4.0-alpha.2` 仅保留为历史记录，不适用于 `0.4.0-rc.1`，也不再是升级目标。
- `0.2.0` 兼容性依据（真实核对 DSH `0.4.0-rc.1` 源码与安装包模块）：宿主 `webServer.register({ kind: 'prefix', path, auth: 'required', handler })`、三参 handler 与 `peer.principal?.kind === 'owner'`、`ctx.effect(register, 'notepaper: API')` 均保持不变；客户端 `window.__ModuleLoader__.load({ id, factory })`、`{ inject: ['slots', 'locale'], apply }`、`main` / `sidebar.panellist` 插槽及注册字段、`{ size, active }` 图标签名与 `locale.register/bind` 均保持不变；用到的 15 个 `--dsw-alias-*` 变量及 `--dsw-elevation-prominent`、`--dsh-frame-*` 在 0.4.0-rc.1 样式中仍有定义，未使用已退役变量；`DSH_HOME` 与 `<DSH_HOME>/storages/notepaper/notes.json` 存储路径不变。因此 `index.js`、`src/host/*`、`client.js`、`cordis.patch.yml` 无运行时改动。
- 已验证：`npm run check`、`npm test`（Node 22）；安装版 `@deepseek-ai/dsh-app-boot` 的 `evaluatePluginCompatibility` 判定 `0.2.0` 兼容 `0.4.0-rc.1` / `0.4.0` / `0.4.1` / `0.4.0-rc.2`，不兼容 `0.3.0-rc.5` / `0.5.0`；以安装版 DSH `0.4.0-rc.1` 的真实 Cordis 与 `dsh-host-webserver`（由 `webserver/authorize` 提供 principal）加载本插件的宿主集成：`/notepaper/api/health`、`/notepaper/api/state` 返回符合预期，匿名 401、guest 403、owner 200，POST 保存写入临时 `DSH_HOME` 下的 `storages/notepaper/notes.json` 并可读回，跨源 POST 403，dispose 后路由 404。
- 未验证：真实 DSH 桌面/浏览器窗口中的客户端 UI 加载、渲染与交互点验（浏览器内 `window.__ModuleLoader__` 实际执行与 React 渲染）；本轮客户端侧完成了 0.4.0-rc.1 源码/主题契约核对与离线客户端注册单测，真实 profile 的安装与桌面界面点验不在本仓库自动化测试范围内。
- 使用 DSH 的 `sidebar.panellist` 与 `main` 插槽注册界面；入口不依赖 Workbench 的 presence 事件，因此 Workbench 启用时仍会注册。DSH 允许用户通过侧栏的 More 菜单取消固定或隐藏面板；如果当前会话列表把侧栏导航滚出了视口，请先把侧栏滚到顶部，在 工作台 / dsh-market 之后、技能库之前找到「便签」。
- 浏览器端模块 id 与包名一致，均为 `dsh-notepaper`。
- 依赖的宿主服务：`webServer`（HTTP API）与 `locale`（界面语言）。

### 已知限制

- 便签只保存在当前 DSH home 的本地 JSON 文件中；不提供设备间云同步，也没有多标签页实时同步。
- 多个标签页同时编辑同一张便签时，以最后写入为准，可能互相覆盖；建议只在一个 DSH 窗口里编辑。
- 正文以纯文本保存和展示，不支持 Markdown 渲染、附件、拖拽排序或撤销/重做。

## 数据与接口

宿主半部在 `/notepaper/api` 挂载以下接口，全部要求工作区所有者身份：

| 方法与路径 | 用途 |
|---|---|
| `GET /notepaper/api/health` | 健康检查 |
| `GET /notepaper/api/state` | 读取全部便签 |
| `POST /notepaper/api/notes/save` | 新建或更新一张便签 |
| `POST /notepaper/api/notes/delete` | 删除一张便签（幂等） |

POST 请求要求 `Content-Type: application/json` 且通过同源校验。更新时未提供的字段会保留；`createdAt`、`updatedAt` 始终由宿主生成。单条标题最多 160 字符、正文最多 20000 字符，最多 1000 条便签。

## 开发

```powershell
npm run check   # 检查全部 JS 语法与 JSON 是否合法
npm test        # 存储、HTTP API、客户端注册/纯函数、插件清单，以及 0.4.0-rc.1 契约回归（文档/清单一致性与主题 token 白名单）
npm pack --dry-run
```

仓库结构：

| 路径 | 说明 |
|---|---|
| `index.js` | DSH 宿主入口，挂载 `/notepaper/api` |
| `client.js` | 浏览器模块：侧边栏图标、便签桌面、编辑器与样式 |
| `src/host/store.js` | JSON 文件存储、校验、串行写入与损坏隔离 |
| `src/host/http.js` | 仅所有者可访问的 HTTP API 适配器 |
| `cordis.patch.yml` | bundle 的 Cordis loader 行 |
| `locale/` | 插件列表使用的标题与描述 |
| `test/` | Node 内置测试运行器的测试 |
| `docs/DESIGN.md` | 设计来源与令牌说明 |

无需 `npm install` 即可运行测试，因为项目没有第三方运行时依赖。

## 设计说明

界面参考 Notion 的设计语言：深海军蓝头图、紫色矩形主按钮、糖果色便签纸、8px 圆角按钮和 12px 圆角卡片。它只是一份设计灵感，不代表 Notion 官方规格、合作或背书；项目未使用 Notion 的商标、字体文件或图片素材。细节、令牌和已知差距见 [docs/DESIGN.md](docs/DESIGN.md)。

## 许可

[MIT](LICENSE) © 2026 XiaoleC05
