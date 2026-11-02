# 时代契约（ERA-CONTRACT）

> 做任何一个新美学时代，只读这份 + `eras/_template/AGENTS.md` + 本时代的 `src/`。
> 设计依据：`docs/superpowers/specs/2026-11-02-era-architecture-design.md`

## 1. 一个时代包是什么

`eras/<slug>/` 一个目录，自包含：页面、样式、脚本、素材、Markdown 源、构建脚本、说明。
时代之间零共享样式 / 零共享脚本 / 零相互引用。

目录里有两类源，别放错：

| 目录 | 内容 | 构建 |
|---|---|---|
| `src/work/` | 内部工作产物：立项、验收记录、素材台账 | ❌ 不构建、不上线 |
| `src/notes/` | 发表笔记的 Markdown 源 | ✅ 构建成 `notes/*.html` |

## 2. 必需文件

| 文件 | 说明 |
|---|---|
| `era.json` | 元数据，见 §3 |
| `index.html` | 时代入口 |
| `build.py` | 构建脚本（从 `_template` 复制） |
| `AGENTS.md` | 本时代的工作说明 |

可选：`era.css`、`era.js`、`entry.css`、`assets/`、`src/work/`、`src/notes/`、`notes/`、`motion/`、`verify/`。

## 3. `era.json`

| 字段 | 必需 | 说明 |
|---|---|---|
| `slug` | 是 | `^[a-z0-9]+(-[a-z0-9]+)*$`，等于目录名；发布后不可改 |
| `order` | 是 | 整数，全局唯一，决定门上的顺序 |
| `name` | 是 | 门上的名称 |
| `years` | 是 | 展示用年代 |
| `summary` | 是 | ≤60 字，门上的副标题 |
| `status` | 是 | `published` / `draft`；draft 不进门、不进 sitemap |
| `notes` | 否 | `{ "dir": "notes", "label": "设计笔记" }` |
| `motion` | 否 | `{ "entry": "motion/index.html", "label": "动效原型" }` |
| `arrival` | 否 | 到场节拍 CSS，默认 `entry.css`（文件不存在就跳过） |
| `legacy` | 否 | 旧路径前缀数组，如 `["/notes/"]`，构建生成 301 |
| `build` | 否 | 构建脚本，默认 `build.py` |

## 4. URL

| 内容 | 地址 |
|---|---|
| 门 | `/` |
| 时代入口 | `/eras/<slug>/` |
| 笔记 | `/eras/<slug>/notes/…` |
| 动效 | `/eras/<slug>/motion/…` |
| 素材 | `/eras/<slug>/assets/…` |

- 站内链接一律相对路径，禁止以 `/` 开头。
- 旧地址：`legacy` 里每条前缀 `p` 生成 `/p → /eras/<slug>/p` 与 `/p/* → /eras/<slug>/p/:splat` 的 301。
- `_redirects`、`sitemap.xml`、`index.html`、`core/eras.json` 都由构建生成，不手写。

## 5. 边界（构建会强制检查）

1. 时代内文件不得引用其他时代、`core/` 内部实现、根 `tools/`。
2. 根层不得出现时代专属文案、色值、字体名。
3. 每个时代自带字体声明只在本时代页面生效。
4. 产物目录只含 `.html` `.css` `.js` 和图片。
5. 违反任一条，`python tools/build_all.py` 失败并指出文件。

## 6. 开工清单

```bash
cp -r eras/_template eras/<slug>
# 改 era.json（slug/order/name/years/summary/status）
# 改 AGENTS.md 标题、index.html、era.css
python tools/build_all.py
```

## 7. 学习美学的工作流

**完整规格**：[`superpowers/specs/2026-11-02-aesthetic-workflow-design.md`](./superpowers/specs/2026-11-02-aesthetic-workflow-design.md)

一句话：一个时代 = 8 个阶段，每阶段固定产物 + 固定门槛 + 固定只读上下文。

```
S0 立项 → S1 考据 → S2 设计系统 → S3 素材与授权 → S4 技术配方 → S5 页面实现 → S6 验证 → S7 交付
```

三条贯穿规则：

1. **单阶段原则**：一次会话只推进一个阶段，结束就落盘、跑门槛、停。
2. **证据优先**：每条结论要么带来源 URL / 实测数值 / 文件路径，要么显式标「未验证」。
3. **只读启动包**：每阶段只读规格 §7 列出的文件；不读其他时代、不读根层实现。

每个时代的进度写在它自己的 `AGENTS.md` 进度表里，过程证据写在 `src/work/验收记录.md`。

## 8. 验收命令

```bash
python tools/build_all.py
python -m unittest discover -s tools/tests -t tools -v
python tools/verify/run_all.py
```
