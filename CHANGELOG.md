# Changelog

## [0.2.0] - 2026-12-28

### Changed

- 兼容基线升级到 DSH 0.4.0-rc.1：包版本由 0.1.1 递增为 0.2.0，`manifest.engines.dsh` 从 `^0.3.0-rc.5` 改为 `^0.4.0-rc.1`（`engines.node` 保持 `>=22`），同时接受 `0.4.0-rc.1`、正式 `0.4.0` 与后续 `0.4.x`；DSH `0.3.0-rc.5` 请继续使用 `v0.1.1`。旧 `engines.dsh` 在安装版 DSH 0.4.0-rc.1 的 `evaluatePluginCompatibility` 中被判为不满足，是本次唯一必须的兼容修复。
- 真实核对 DSH 0.4.0-rc.1 契约（源码工作区 + 安装版 app.asar 模块）后确认宿主与客户端运行时无需改动：`webServer.register({ kind: 'prefix', path, auth: 'required', handler })`、三参 handler 与 `peer.principal?.kind === 'owner'`、`ctx.effect`；客户端 `window.__ModuleLoader__.load({ id, factory })` 与 `{ inject: ['slots', 'locale'], apply }`、`main` / `sidebar.panellist` 插槽及注册字段、`{ size, active }` 图标签名、`locale.register/bind` 均保持不变；使用的 15 个 `--dsw-alias-*` 主题变量与 `--dsw-elevation-prominent`、`--dsh-frame-top-clearance`、`--dsh-frame-overlay-top` 在 0.4.0-rc.1 样式中仍有定义，未使用已退役变量（如 `--dsw-alias-bg-layer1`、`--dsw-alias-success`）；`DSH_HOME` 与 `<DSH_HOME>/storages/notepaper/notes.json` 存储路径不变。
- 真实宿主集成验证（安装版 DSH 0.4.0-rc.1 的 Cordis + `dsh-host-webserver` + `webserver/authorize` 提供 principal，临时 `DSH_HOME`）：`/notepaper/api/health`、`/notepaper/api/state` 返回符合预期，匿名 401、guest 403、owner 200，POST 保存写入并读回 `storages/notepaper/notes.json`，跨源 POST 403，dispose 后路由 404。
- 测试：`test/manifest.test.js` 更新为 0.2.0 与 `^0.4.0-rc.1`，新增 README（DSH 徽章、engine 范围、已验证/未验证声明、v0.1.1 指引）与 CHANGELOG（当前版本、engine 范围、历史保留）同 manifest 的一致性回归；`test/client.test.js` 新增 0.4.0-rc.1 主题 token 白名单与退役 token 守卫；`test/http.test.js` 新增 WebRoute 形状、`ctx.effect` 注册/释放与缺失/异常 principal 拒绝回归。既有断言未放宽。
- `README.md` 的 DSH 徽章、安装适用声明、兼容性说明更新为 `0.4.0-rc.1`，并如实写明验证范围与未验证项。
- 历史保留：`0.1.1`（恢复 DSH 0.3.0-rc.5 基线）、`0.1.0`（首个公开版本）与误发的 `0.4.0-alpha.2`（仅改版本号/engines、未实测兼容）继续保留在下方记录中；旧 tag `v0.1.0` / `v0.4.0-alpha.2` / `v0.1.1` 及其 Release 不变。

### Verified

- `npm run check`、`npm test`（Node 22）通过；安装版 `@deepseek-ai/dsh-app-boot` 的 `evaluatePluginCompatibility` 对 `0.4.0-rc.1` / `0.4.0` / `0.4.1` / `0.4.0-rc.2` 返回兼容，对 `0.3.0-rc.5` / `0.5.0` 返回不满足。
- 真实宿主集成（见上）通过；GitHub Actions CI 在 PR 与合并后的 `main` 上绿。

### Not verified

- 真实 DSH 桌面/浏览器窗口中的客户端 UI 加载、渲染与交互点验（浏览器内 `window.__ModuleLoader__` 实际执行与 React 渲染）；本轮仅完成源码/主题契约核对、离线客户端注册单测与真实宿主 HTTP 集成验证。

## [0.1.1] - 2026-12-26

### Changed

- 纠正适配基线：从误发的 DSH 0.4.0-alpha.2 回到 DSH 0.3.0-rc.5，包版本由 0.1.0 递增为 0.1.1，`manifest.engines.dsh` 改为 `^0.3.0-rc.5`；README 的 DSH 徽章、安装适用声明与兼容性说明同步为 rc.5。
- 以恢复的原 rc.5 实现为基线，保留 0.1.0 的全部功能与现有宿主/客户端行为，GitHub Actions CI 不变。
- 误发的 alpha2 版本（版本号 0.4.0-alpha.2）仅作为历史记录，不适用于当前基线，也不再是升级目标；SemVer 上 0.1.1 高于 0.1.0；实际原地替换与旧版本保留行为未在本轮验证，安装前请备份。
- manifest 测试改用精确版本断言（0.1.1）并同步 `engines.dsh` 期望。

## [0.1.0] - 2026-12-24

### Added

- 首个公开版本：在 DSH 侧边栏注册「便签」入口，并打开独立的便签桌面。
- 便签的创建、编辑、置顶、7 种颜色、搜索与颜色筛选。
- 650ms 防抖自动保存、关闭前刷新、跨面板共享的串行写入队列、保存状态提示与失败重试；重开编辑器时旧保存回包不会误清新改动。
- 保存失败时以「未保存」标记便签，草稿写入浏览器草稿缓存，切换面板或刷新后可恢复；保存成功后自动清理。
- 宿主 JSON 存储、原子写入、所有者鉴权与同源 POST 校验；整文件损坏时隔离备份，个别条目无效或重复时保留合法便签并为原文件留备份。
- 简体中文 / English 界面，明暗主题适配，键盘操作与焦点管理。
- GitHub Actions CI、Node 内置测试运行器的测试与语法检查。
