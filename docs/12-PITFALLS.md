# 12 · 踩坑记录

只记录会重复踩的技术坑。UI 视觉、字号、对齐这类问题不写进本文件，改由设计文档和提交说明记录。

## 1. 直接双击 `index.html`

- 现象：页面停在加载页，只剩字标和进度条，所有 `data-i18n` 文案为空。
- 原因：浏览器用 `file://` 打开时限制 ES module、`fetch` 和 import map。
- 处理：用 `npm run dev`，打开 `http://127.0.0.1:5190/`。`index.html` 里保留了中文默认文案，并在 `file://` 下提示改用本地服务器。

## 2. 鼠标攻击与拖拽视角

- 现象：拖动鼠标环视时也会发射灵符。
- 原因：在 `mousedown` 就写入攻击的 pressed 状态，无法区分点击和拖拽。
- 处理：`mousedown` 只记录按键位置，`mouseup` 时移动距离小于阈值才写入 `attack`；见 `src/core/input.js`。不要改回按下即攻击。

## 3. Canvas 与 WebGL 抢上下文

- 现象：WebGL 初始化失败，或 2D 占位画布覆盖 3D。
- 原因：同一张 `#view` canvas 先取了 `2d` 上下文，之后不能再取 WebGL。
- 处理：`src/render/placeholder.js` 惰性获取 2D 上下文；Three.js 初始化时由 WebGL 独占 canvas。

## 4. `data-i18n` 会清空子节点

- 现象：标题副文案里的强调 span、换行或图标在初始化后消失。
- 原因：i18n 用 `textContent` 写入整个元素。
- 处理：把需要保留结构的文案拆成多个 key，或在 i18n 之后再渲染结构化内容。标题轮换文案就是由 `title.js` 在 i18n 之后按片段渲染。

## 5. 离线时间跳跃

- 现象：回到游戏时日志刷屏，或时间推进过多导致需求归零。
- 原因：逐秒模拟 7 天，并且每次都写日志。
- 处理：`lastSeen` 缺失时跳过；最长 7 天；按 5 分钟步长推进；活动 `finish/choose` 用 silent 模式，最后只写 3–4 条摘要。
- 注意：新增存档字段必须有默认值，旧档不能崩。

## 6. 存档字段与迁移

- 现象：旧档读入后新功能报错或数值为 `undefined`。
- 原因：直接读 `G.state.xxx.yyy`，没有合并默认值。
- 处理：在 `src/core/save.js` 的 `defaultSave()` / `migrate()` 里补默认值；运行时仍然用可选链和兜底值。

## 7. 构建与依赖

- 现象：没有 `node_modules` 时游戏跑不起来，或 `dist/` 被提交。
- 原因：把运行时依赖和开发依赖混在一起。
- 处理：Three.js 走 `vendor/three`，运行时不需要 Node；`node_modules`、`dist/` 不提交。`build.mjs` 只负责复制可运行文件。

## 8. 素材清单

- 现象：新增素材 404，或发布审计找不到许可。
- 原因：文件放进了 `assets/`，但没有登记 `assets/manifest.json`。
- 处理：每个素材补 `file/type/author/license/source`；二进制地形与 UI 图同样登记。授权文本按 `docs/07-ASSETS-LICENSING.md`。

## 9. Git 推送与令牌

- 现象：`git push` 403，或令牌出现在仓库里。
- 原因：使用了旧令牌，或把令牌写进 remote / 文件。
- 处理：令牌只放在仓库外的本地文件；推送用一次性 URL，不写入 `.git/config`。提交作者固定为项目所有者，不加 AI 署名。

## 10. 沙箱验收的边界

- 现象：本地检查全过，但真实画面仍有问题。
- 原因：沙箱没有真实浏览器和 WebGL。
- 处理：提交前至少跑 `node --check`、JSON/import-map 校验、`node build.mjs`、启动脚本和 Node harness；静态 UI 用 `ui-preview.html` 截图检查。不要声称做过真实 3D 视觉验收。

## 11. 数据路径

- 现象：在开发机正常，换机器后 404。
- 原因：代码里写了绝对路径或依赖当前工作目录。
- 处理：运行时一律用相对 URL（如 `data/text/title-lines.zh-CN.json`）；开发工具路径通过参数传入，不写进游戏代码。
