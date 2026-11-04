# 交接：gaslight-1891「煤气灯下的侦探」时代包

> 写于 2026-11-04。下一次开新对话做这个时代时，先读本文件 + `eras/gaslight-1891/AGENTS.md` + `docs/ERA-CONTRACT.md`，不用从头翻历史。

## 一句话状态

站点已重构为「时间门 + 时代包」：`/` 是时间门，每个时代是 `eras/<slug>/` 下的自包含包。
苏联包 `soviet-1923` 已上线；第二个时代包 `gaslight-1891` 的 **S0–S6 已做完、停在 S7（未发布）**，本地仓库领先 `origin/main`，**还没 push**。

## 从哪儿继续（按优先级）

1. **S7 发布决定**：确认视觉后，把 `eras/gaslight-1891/era.json` 的 `"status": "draft"` 改成 `"published"`，跑 `python tools/build_all.py`，时间门就会列出这个时代、sitemap 收录、`/eras/gaslight-1891/` 可直达。发布靠 `git push` 触发 Cloudflare Pages 自动重建。
2. **窄屏 390 复检**：最后几轮只改了桌面版式，窄屏截图是改动前拍的。用
   `node tools/verify/shot-cdp.mjs eras/gaslight-1891/index.html _shots 390 844 board= r1=#/case/1 r2=#/case/2 r3=#/case/3 r4=#/case/4`
   逐张看，确认无横向溢出（`@media (max-width:900px)` 里已把晚报版式改回单列 flex，但没复检）。
3. **阅读态细节（可选打磨）**：
   - case-4 杂志版：Paget 插图 scrap 在首屏底部被纸张底边裁掉一截。做法参考晚报版（case-1）：把 figure 收进网格右栏，或把插图 `max-height` 压到 30vh 以内。
   - case-3 周报：三栏排完后左下留白偏多，可补一个小图版（铅字/网点）。
   - case-1 晚报：右栏顶部图版已不裁图；如果想更像「时间线」，可把「时间线」那段做成横向刻度尺。
4. **板面底铺**（用户在乎的「悬空感」）：目前 8 张真报纸 + 2 张桌面散页，关键报纸背后 1–2 层。用户说过「关键报纸正后面保留 1–2 个即可」，若再加，优先填中右/底部空处。
5. **下一个时代**：`cp -r eras/_template eras/<slug>` → 改 `era.json` → 按 S0–S7 走。不要碰苏联包。

## 这个时代现在长什么样

- 证据板（`#/`）：暗色事务所内景（CSS 画的房间）+ 满墙真实公有领域报纸 + 桌面散页 + 18 张剪报/版画/封面/照片 + SVG 红线把四份关键报纸连成证据链 + 顶部 HUD + 案件标签。
- 四份关键报纸各自不同，点开是**四种不同的阅读版式**（这是最后一轮做的重点）：

| 报纸 | 性格 | 板面差异 | 阅读版式 |
|---|---|---|---|
| THE EVENING LANTERN 晚报 | 时间线／现场 | 黑体报头、手写批注、竖排期号 | 网格：左栏正文两列，右栏图版（煤气灯设计图）+ 引言，底部横贯「线索」条 |
| THE ILLUSTRATED CONSTABLE 警察报 | 通缉档案 | 编号戳、档案照缩略图 | 左文右照：左栏正文，右栏双联档案照 + 图注 |
| THE GRAPHIC LEDGER 印刷技术周报 | 技术／工艺 | 三栏示意的排版声明 | 三栏技术版（column-count:3 + 栏线） |
| THE STRAND CASEBOOK 连载杂志 | 连载／引文 | 中央标题、封面缩略 | 窄栏居中（max-width 34rem），插图居中，文末 TO BE CONTINUED |

- 视觉配方按用户 8 条要求落地：毛边 `clip-path`、3D 卷角阴影 `::after`、茶渍/指纹/墨点 `mix-blend-mode:multiply`、密排中文衬线、极小 `text-shadow` 墨洇、维多利亚双线、木刻/钢笔画素材替换平图标、卡片边缘的「裁剪残余」（左右两条撕口残片）。
- 红线是明确标注的**现代转译**（1891 年没有红线钉板），文档里写清楚了，不是考据错误。

## 关键文件

| 路径 | 是什么 |
|---|---|
| `eras/gaslight-1891/index.html` | 板面 + 四篇文章（内容都在这里） |
| `eras/gaslight-1891/era.css` | 全部样式（约 1370 行，按「轮」追加，末尾是四份报纸的阅读版式） |
| `eras/gaslight-1891/era.js` | 状态机、hash 路由、FLIP 聚焦、拼贴拆块、红线、撕口残片、茶渍/卷角 |
| `eras/gaslight-1891/era.json` | `status: draft`（发布开关） |
| `eras/gaslight-1891/src/notes/01–04` | 考据／设计系统／素材授权／技术配方 |
| `eras/gaslight-1891/src/work/` | 立项、来源审计、页面概念、素材清单、验收记录 |
| `tools/build_all.py` | 全站构建 + 体检（时代包 → 时间门 → sitemap → redirects） |
| `tools/verify/shot-cdp.mjs` | CDP 精确视口截图（390 不会被拉到 512） |
| `tools/verify/static-check.ps1` | 单时代静态检查（.ps1 必须带 BOM） |
| `_本地素材-作品截图/gaslight-1891/` | 历史截图（最新一张在 `_shots/`） |

## 命令

```powershell
cd C:\Users\23077\Desktop\work_place\网页制作工作区
python tools/build_all.py                    # 构建 + 体检，2 时代 26 页面
python -m unittest discover -s tools/tests -t tools   # 28 个用例
python tools/verify/run_all.py               # 构建 + 单测 + 路由 + 静态检查
node tools/verify/shot-cdp.mjs eras/gaslight-1891/index.html _shots 1440 900 r1=#/case/1
```

改完必须再跑一次 `python tools/build_all.py`，连续两次构建 `git diff` 应为空（幂等）。

## 已知坑

- `.ps1` 用 edit 改会丢 UTF-8 BOM → Windows PowerShell 解析报错。要改用
  `New-Object System.Text.UTF8Encoding($true)` 重写整个文件（.NET 用进程 cwd，不是 PS 的 location）。
- `subprocess` 读中文要设 `PYTHONIOENCODING=utf-8`。
- 静态检查对 `--x/--y/--r` 这类内联 CSS 变量会误报，`era.css` 里已在 `:root` 补了默认值。
- headless Chrome 的 `--window-size=390` 实际最小 512 → 窄屏一律用 `shot-cdp.mjs`。
- `python -m unittest discover` 需要 `tools/tests/__init__.py`（已有）。
- 时代包内禁止引用 `core/` 和 `tools/`；站内链接一律相对路径。

## 交接时仓库状态

- 分支 `main`，本地领先 `origin/main`（含本时代全部工作），**未 push**。
- 本文件所在的提交之后，工作区应为干净。
- 线上站点仍是重构前的苏联时代版本，未被影响。

## 新对话开场提示词（可直接粘贴）

> 继续做 look4end 的第二个时代包 `eras/gaslight-1891`。先读
> `docs/HANDOFF-gaslight-1891.md`、`eras/gaslight-1891/AGENTS.md`、`docs/ERA-CONTRACT.md`，
> 再 `git status` + `python tools/build_all.py` 确认干净可构建。
> 这次先做窄屏 390 复检（4 个阅读态 + 板面截图逐张看），然后决定是否把 `era.json` 改成 published 并 push 上线。
> 视觉方向不变：Sherlock Holmes / The Strand / Paget 铜版画 / 真实维多利亚报纸 / 红线证据板。
