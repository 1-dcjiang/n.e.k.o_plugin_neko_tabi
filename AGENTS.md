# AGENTS.md

给 AI 协作者的紧凑规则。完整要求见 `docs/DEVELOPMENT-REQUIREMENTS.md`。

## 先读

- 设计：`docs/00-VISION.md`、`docs/01-GAME-DESIGN.md`。
- 技术：`docs/06-TECH-ARCHITECTURE.md`、`docs/13-MEMORY-AND-HOST.md`。
- 规则：`docs/DEVELOPMENT-REQUIREMENTS.md`、`docs/09-QA-RISKS.md`。
- 素材：`docs/07-ASSETS-LICENSING.md`。

## 红线

- N 未获用户明确同意：开始写代码、搭工程、批量改文件。
- N 绝对路径/私有信息：盘符路径、用户主目录、挂载路径、用户名、机器名、令牌、邮箱、IP、内网地址、参考项目本机路径。
- N 超长注释/多段说明；文件头只写一行模块注释。
- N 玩家可见文本硬编码；进 `locales/` 或数据表。
- N 角色模型、角色立绘、majo 的 18 段原创配乐、9 张生成贴图。
- N 《魔女之旅》角色、地名、剧情、标题、官方图。
- N 提交测试脚本、截图、临时文件、`dist/`、缓存、存档。
- N 提交令牌、密码、cookie、私钥或个人邮箱。
- N AI 共同作者、`Co-Authored-By`、AI 头像或生成器署名。
- N 写宿主记忆库、截屏、注入键鼠、启动外部进程。
- N 声明或调用宿主记忆/对话读取；插件记忆只写 `data_path("memory")`，人设只读，对话只走官方 `push_message`。

## 必须

- M 文档先行：玩法/系统/字段变化先改 `docs/`，再改代码。
- M 路径用相对路径或配置/环境变量；示例用 `<workspace>`、`<data-dir>`。
- M 代码文件头一行注释说明模块作用；复杂逻辑最多一行注释。
- M 系统通过 `G` 上下文；跨系统用可选链。
- M `update()` 不抛异常、不每帧分配、不遍历整场景。
- M 新存档字段在 `defaultState()` 有默认值；有版本/迁移。
- M 新素材在 `assets/manifest.json` 登记；CC-BY 署名；OFL/MIT/Apache 保留声明。
- M 提交作者为项目所有者；本地身份只写 `.git/config`。
- M 前端先跑；后端/宿主通过 `HostBridge` 抽象接入。
- M 测试用一次性存档；提交前跑语法、单测、存档往返、素材审计。

## 目录

- 仓库：`Nekotabi/`，只放源码、文档、配置、正式测试。
- 外层工作区：素材源、一次性测试、截图、临时脚本，不提交。
- 参考项目只读，不复制进仓库。

## 命令（实现后补）

```text
node --check <file>
node build.mjs
python -m pytest -q tests
python -m ruff check .
```

## 完成定义

文档已更新；无绝对路径/私有信息；无超长注释；测试通过；存档往返通过；素材已登记；无 IP/未授权素材；性能不超预算。
