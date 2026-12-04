# Nekotabi · 猫旅

> 一个 N.E.K.O 插件：猫娘在大世界里自由生活，主人以观察或化身两种方式陪她旅行、居住、建造和逛街。

**Nekotabi** 是项目正式名称，中文名 **猫旅**，插件 id 为 **`neko_tabi`**。

## 当前状态

**可运行的大世界切片。** 已接入 Three.js 地形、水面、天空、房屋、树木花草、主人与猫娘模型、扫帚飞行、低空尾迹、传送法阵和可打包小屋。标题页与游戏内 HUD 采用蓝白奶油布局；猫娘模型与 UI 结构复用项目所有者自有的 `neko_world`。插件后端已接入**插件自有记忆/情绪/需求/关系**、只读宿主人设和官方 `push_message` 事实注入；猫娘 AI、建造与灯镇经济仍在逐步完善。

本地运行：

```text
python tools/dev_server.py --port 5190
```

打开 `http://127.0.0.1:5190/`。观察模式拖动鼠标环视；Tab 切换化身；WASD 移动、Shift 跑步、Space 跳跃；F 骑扫帚，Space/C 升降、Shift 加速、松开悬停；鼠标左键发射灵符；Q 闪避；E 交互；R 摸摸猫娘。

只看界面与玩法大纲：打开 `http://127.0.0.1:5190/ui-preview.html`，不需要进入 3D 世界，也不需要 WebGL。

插件后端与宿主：

- `plugin.toml` 声明 `neko_tabi` 插件；面板入口为 `dist/index.html`，发布前先运行 `node build.mjs`。
- 记忆/情绪/需求/关系只写插件自己的 `data_path("memory")`；不读宿主记忆或对话库。
- 宿主人设只读 `config/characters*.json`；重要事件通过官方 `push_message` 注入事实，猫娘台词仍由宿主人设生成。
- 后端测试：`python -m unittest discover -s tests -p 'test_backend_memory.py' -v`。
- 详细边界见 [docs/13-MEMORY-AND-HOST.md](docs/13-MEMORY-AND-HOST.md)。

## 一句话玩法

猫娘在整张大地图、家和小院里按自己的意愿生活；主人默认以观察模式陪着她，也可以切换到化身模式，以实体身份进入世界，猫娘出门时变成 Q 版小宠物跟随。玩家可以和小屋、家具、商店、城镇互动，带着家旅行，慢慢把一处风景变成自己的住处。

## 核心决定

- **形态**：N.E.K.O 插件。前端（静态 HTML/JS/Three.js）与 Python 后端已分层：后端负责插件自有记忆、情绪、关系、宿主人设只读和消息注入，前端继续可独立调试。
- **双模式**：
  - 观察模式（默认）：主人是无形陪伴，看猫娘生活，可以请求、邀请、一起看电视/做饭/逛街，但不直接控制她。
  - 化身模式：主人是实体第二化身，自己走或骑扫帚；猫娘在家保持正常形态，出门自动变成 Q 版小宠物跟随，提供 buff / 协助攻击接口。
- **猫娘**：整张大地图 + 家 + 院子自由生活；1:1 真实时间；时段驱动光照、天气、店铺、需求和可用活动，但没有固定时间表。
- **行为系统**：生活、情感、需求、交互、想法、天气、关系等系统共同决定她做什么；主人的请求是邀请，她可以接受或拒绝。
- **双向陪伴**：她也会主动邀请主人、表达愿望。
- **传送法阵**：猫娘或主人任意一方首次探索/交互即解锁，双方可用、无消耗；用于长距离移动和汇合。
- **模拟分层**：活动区高精度；远处抽象推进。插件关闭/主人离线时按时间跳跃生成摘要。
- **v1 不做战斗**；Q 版宠物的 buff / 协助攻击先预留接口。
- **家**：可携带小屋、选址展开、室内家具自由摆放；模块化外观、耕地、泳池、城市经济放后续阶段。

## 目录

```text
Nekotabi/                  ← 当前 git 仓库；只放源码、文档、正式测试、运行时资产
  docs/                    ← 设计与开发文档
  src/                     ← 游戏源码
  tests/                   ← 正式测试（后续创建）
  assets/                  ← 运行时资产与 manifest
  data/                    ← 按 world/catgirl/economy/home/text 分目录的运行时数据
  vendor/                  ← Three.js 与 GLTFLoader（保留 MIT）
```

素材源文件、一次性测试、截图、实验脚本放在外层工作区（路径由本地环境决定，不写进代码或文档）：

```text
<workspace>/               ← 外层工作区
  assets-src/              ← 原始素材、导出源文件、授权记录
  test-lab/                ← 一次性测试脚本、截图、临时日志
  _scratch/                ← 用完就删的实验
  majo-no-tabitabi-main/   ← 参考项目，只读，不进入本仓库
  Nekotabi/                ← 当前 git 仓库
```

## 文档索引

| 文档 | 内容 |
|---|---|
| [docs/00-VISION.md](docs/00-VISION.md) | 愿景、产品形态、边界 |
| [docs/01-GAME-DESIGN.md](docs/01-GAME-DESIGN.md) | 核心循环、双模式、猫娘生活、世界与家 |
| [docs/02-CAT-GIRL-AI.md](docs/02-CAT-GIRL-AI.md) | 需求/情感/生活/想法/天气/关系系统与行为决策 |
| [docs/03-WORLD-TRAVEL.md](docs/03-WORLD-TRAVEL.md) | 大地图、传送法阵、两层模拟、家与院子 |
| [docs/04-HOME-BUILD.md](docs/04-HOME-BUILD.md) | 可携带小屋、模块化建造、室内自由摆放 |
| [docs/05-CITY-ECONOMY.md](docs/05-CITY-ECONOMY.md) | 商店、交易、买房与城市交互 |
| [docs/06-TECH-ARCHITECTURE.md](docs/06-TECH-ARCHITECTURE.md) | majo 底座、插件边界、模块划分、存档 |
| [docs/07-ASSETS-LICENSING.md](docs/07-ASSETS-LICENSING.md) | 代码/素材许可、IP 隔离、导入与署名 |
| [docs/08-ROADMAP.md](docs/08-ROADMAP.md) | 阶段、里程碑、交付物 |
| [docs/09-QA-RISKS.md](docs/09-QA-RISKS.md) | 验收、性能预算、风险 |
| [docs/10-GAMEPLAY-EXPANSION.md](docs/10-GAMEPLAY-EXPANSION.md) | 大世界切片、猫娘生活、家园、城镇与旅行扩展 |
| [docs/11-DATA-LAYOUT.md](docs/11-DATA-LAYOUT.md) | data 目录结构、标题轮换文案格式 |
| [docs/12-PITFALLS.md](docs/12-PITFALLS.md) | 重复踩坑与规避方式 |
| [docs/13-MEMORY-AND-HOST.md](docs/13-MEMORY-AND-HOST.md) | 插件自有记忆/情感、宿主人设只读、push_message 与权限 |
| [docs/GIT-WORKFLOW.md](docs/GIT-WORKFLOW.md) | 作者署名、分支、提交、推送与令牌安全 |
| [docs/DEVELOPMENT-REQUIREMENTS.md](docs/DEVELOPMENT-REQUIREMENTS.md) | 开发要求、仓库纪律、测试与提交规则 |
| [AGENTS.md](AGENTS.md) | 给 AI 协作者的紧凑规则 |

## 参考项目

- `majo-no-tabitabi-main`（`majo-no-tabitabi` 2.1.0，MIT）：仓库外的只读参考。世界、地形、天空、水面、植被、飞行、魔法、尾迹粒子、存档与验收工具的设计参考；代码按本项目结构重写或移植，保留 MIT 声明。
- `neko_cabinworld`：项目所有者自有的旧插件，只参考 `plugin.toml`、`/runs`、Python 状态机、每用户存档的写法。
- `neko_world`：项目所有者自有的旧项目，复用标题页/游戏内 HUD 的蓝白奶油布局与猫娘模型。

## 许可

新项目代码采用 Apache-2.0。引用的第三方代码与素材按各自许可保留声明：

- majo 代码 MIT；作者已同意使用现有地图与项目素材扩展玩法；CC0/CC-BY 逐项署名。
- 角色模型、角色立绘、角色衣装卡、原作字标与《魔女之旅》IP 继续排除。
- 18 段原创配乐与非角色生成贴图在授权范围内使用，保留曲名/作者/来源。

完整规则见 [docs/07-ASSETS-LICENSING.md](docs/07-ASSETS-LICENSING.md)。

## 下一步

1. 浏览器实机验收 3D 切片，修资源/相机/碰撞问题。
2. 接猫娘生活扩展与共同活动，补家具摆放、菜地与院子。
3. 接灯镇商店、货币、房产与猫娘自主购物。
4. 持续补测试、素材审计和性能预算；提交前按 `docs/GIT-WORKFLOW.md` 检查。
