# skill 使用建议（promp-t）

> 配套 `AGENTS.md` 与 `documents/history/` 下的历史计划/审查文档使用。
> 目的：把本地可用的 engineering skills 和 promp-t 的日常任务对应起来，避免"有 skill 但想不到用、或用了不对口的 skill"。

## 1. 当前可用的 skill 盘点

本机 skill 根目录：`C:\Users\xdrea\.agents\skills\`，共 38 个（名称以目录为准）：

- **需求与计划**：`to-spec`、`to-tickets`、`grilling`、`grill-me`、`grill-with-docs`、`loop-me`、`wayfinder`、`ask-matt`、`to-questionnaire`、`wait-what`
- **实现与验证**：`implement`、`implement-spec`、`tdd`、`prototype`、`diagnosing-bugs`、`research`
- **审查与评审**：`code-review`、`triage`、`retro`、`pr`、`git-guardrails-claude-code`
- **架构与设计**：`codebase-design`、`improve-codebase-architecture`、`domain-modeling`、`setup-ts-deep-modules`、`software-factory`、`migrate-to-shoehorn`
- **文档与写作**：`writing-for-agents`、`writing-beats`、`writing-fragments`、`writing-shape`、`perfect-docs`、`handoff`、`claude-handoff`
- **环境与其他**：`setup-matt-pocock-skills`、`wizard`、`teach`、`scaffold-exercises`、`ea`

## 2. 按任务场景推荐组合

| 任务 | 推荐 skill | 说明 |
| --- | --- | --- |
| 不确定该用哪个 skill | `ask-matt` | 路由器，先问它 |
| 新功能（类似 Follow / Settings 类） | `to-spec` → `to-tickets` → `implement`（或 `implement-spec`） | 先把需求写成可验收条目，再逐张 ticket 做；和 `AGENTS.md` 的验收清单保持一致 |
| 纯函数解析层（`comfy.ts`、`comfyWorkflow.ts`、`workflowCopy.ts`、`windowBounds.ts`） | `tdd` | 解析逻辑已经全部可单测（`bun test`），适合红-绿-重构；`tests/png.ts` 的 `buildTestPng` 可直接当夹具 |
| 交互/状态机（`useFolderListing`、`useImageLoader`、`useFollowSelection`） | `prototype` 或先写纯函数再 `tdd` | hooks 本身难单测，把判定逻辑抽成纯函数（如 `reconcileListing`、`resolveWheelDirection`）再测 |
| 设计取舍拿不准（例如 Explorer 多标签判定、轮询线程生命周期） | `grilling` / `grill-me`；要沉淀 ADR/术语用 `grill-with-docs`、`domain-modeling` | promp-t 已有不少"为什么这么写"的决策（WM_COPYDATA、COM 轮询），值得留 glossary/ADR |
| Bug 排查（例如 Follow 不生效、窗口恢复异常） | `diagnosing-bugs` | 先复现再假设；Rust 侧已有 `#[ignore]` 的实机测试可当验证手段 |
| 代码审查 | `code-review` | 两轴（Standards / Spec）审查；**本仓库尚未配置 issue tracker**，见第 4 节 |
| 查 Tauri v2 / `windows` crate / Arke API 的一手资料 | `research` | 产出放 `documents/`；对 Rust/Windows API 细节（如 `IShellWindows`、`set_size` 语义）比凭记忆更可靠 |
| 架构整理（`constants.ts` 拆分、props 合并、缓存模块） | `codebase-design`、`improve-codebase-architecture` | promp-t 体量小，`setup-ts-deep-modules` 只有在想严格执行深模块边界时才值得上 |
| 改 `AGENTS.md` / 写 skill | `writing-for-agents` | 本仓库 `AGENTS.md` 就是事实上的规格文档，改它等于改 spec |
| 会话交接/复盘 | `handoff`、`claude-handoff`、`retro` | 长任务（阶段 8–10 这种）适合在阶段结束后 `retro` |
| 发布/PR | `pr` | `release` 由 `scripts/release.ts` 负责，写 PR 正文时用 `pr` |
| 需要人工验收的步骤 | `wizard` | 生成交互式清单（Follow Arke、Follow Windows Explorer 多标签、detached monitor、无签名安装提示）。注意：wizard 产出 bash 脚本，Windows 上要用 Git Bash/WSL |
| 防误操作 | `git-guardrails-claude-code` | `bun run release` 会 push tag，agent 会话里建议启用 push/reset 拦截 |

**不推荐/低价值（对 promp-t）**：

- `scaffold-exercises`、`teach`：非教学仓库。
- `perfect-docs`：promp-t 没有文档站点，只有 `README.md` 与 `documents/`。
- `loop-me`：属于"在这个 workspace 里反复打磨 spec"的流程，单个小功能不需要。
- `wayfinder`：面向"一次装不下的大型工作"的决策地图；promp-t 当前用 `documents/history/PLAN.md` 的阶段表就够。
- `migrate-to-shoehorn`：`tests/` 里 `as` 断言没到需要迁移的规模（`src/lib/release.ts`、`scripts/*.ts` 有少量 `as Record<string, unknown>`），想统一测试类型时再考虑。
- `wait-what`：只在对话中表达没讲清楚时用。

## 3. 建议新增的仓库专属 skill（或先用轻量文档试运行）

现有通用 skill 覆盖不到 promp-t 的几个"只在 Windows 上、只在实机才验得了"的环节。建议先写成 `documents/` 下的短文档；如果发现自己反复查同一份内容，再升级为 `.agents/skills/` 里的 repo skill（避免 speculative generality）。

| 候选 | 解决什么 | 形态建议 |
| --- | --- | --- |
| `follow-troubleshoot` | Follow Arke / Follow Windows Explorer 不生效时的排查顺序：前台窗口类（`ArkeWindow` / `CabinetWClass`）、Arke 是否以管理员运行（`WM_COPYDATA` 被拦截）、Explorer COM 是否可达、Rust 线程是否启动失败、手动实机测试 `cargo test --manifest-path src-tauri/Cargo.toml --lib -- --ignored`、事件名 `arke-selection` / `windows-explorer-selection` 是否被前端收到 | skill（含 checklist + 命令 + 常见原因） |
| `manual-acceptance` | `AGENTS.md` 验收项中必须人工确认的部分：Windows Explorer 多标签切换、虚拟位置/压缩包、detached monitor 恢复、最大化后取消最大化、无签名安装提示 | 一页清单文档，`wizard` 生成交互版（Windows 下用 Git Bash） |
| `comfy-fixture` | 给 `tests/png.ts` 的 `buildTestPng` 增量扩展：新增 `iTXt` / 空值 `tEXt` / 大 workflow（MB 级）夹具的生成方式，以及 `data/` 样本名 | 文档；若频繁加夹具再升级 |
| `perf-baseline` | 度量 workflow JSON 解析次数与耗时（对应 `documents/history/OPTIMIZATION-REVIEW.md` #3），以及峰值内存占用 | 一个 `scripts/` 下的 bun 微基准 + 文档说明如何对比改前改后 |
| `release-runbook` | `bun run release` 的完整链路：`next-version.ts` → `set-version.ts` → `release.ts` → tag → GitHub Actions（Windows exe + macOS DMG）；出问题时在哪一步回滚 | 文档即可（脚本已经自动化，skill 收益有限） |

## 4. 使用时的注意事项（结合 2026-12-29 的 code-review）

1. **`code-review` 需要固定点和 Spec**。本仓库没有 issue tracker（无 `docs/`、`specs/`、`.scratch/` 目录），也尚未配置 `setup-matt-pocock-skills`。当前可用做法：
   - 固定点：`git rev-parse <tag/main>`（例如 `v26.12.9`）；
   - Spec：用 `AGENTS.md` 的 Key design + Acceptance criteria（本次复查即如此）；
   - 更规范的做法是先跑 `/setup-matt-pocock-skills` 配置 tracker，或把功能需求持续写进 `documents/`，让 `to-spec` 有地方落。
2. **`code-review` 的技能说明要求并行子代理**；当前 IDE 环境没有子代理派生工具，实际执行时由同一会话分别按 Standards / Spec 两轴审同一份 diff，结论里注明了这一点。
3. **skill 产出要落到 `documents/`**。项目惯例：计划/审查/历史都为中文 Markdown；已实施完毕的计划与审查文档归档到 `documents/history/`（`PLAN.md`、`PLAN-HISTORY.md`、`CODE-REVIEW.md`、`OPTIMIZATION-REVIEW.md`），当前待办留在 `documents/TODOs.md`；`README.md`、`documents/README.zh-CN.md`、`AGENTS.md` 随功能同步。
4. **遵守 `AGENTS.md` 的 Non-goals**。用 `implement` / `prototype` / `improve-codebase-architecture` 时最容易越界（加依赖、加路由/状态库、加设置文件、加未要求的 UI）。每次改动前先对照"Non-goals (do not implement)"和"Code conventions"（英文 UI 文案、`localStorage`、不要 `any`、`bun add/remove`）。
5. **Windows 环境**：命令走 pwsh；`wizard` 生成的是 bash 脚本，需要 Git Bash 或 WSL；Rust 侧带 `cfg(windows)` 的测试和 COM 行为只能在 Windows 上验证。
6. **审查/优化文档的优先级要跟代码同步**：`documents/history/OPTIMIZATION-REVIEW.md` 的 #1（Follow 轮询线程启动失败后无法恢复）和 #2（`useOpenWith` 去重）已在 2026-12-29 实施；下一轮 `code-review` 若固定点覆盖到旧提交，仍可能看到旧问题，属于预期行为，不是重复劳动。

## 5. 一句话映射

```text
想法 → to-spec / grilling → to-tickets → implement / implement-spec（纯逻辑用 tdd）
不确定用什么 skill → ask-matt
报 bug / 不确定原因 → diagnosing-bugs
要评审 → code-review（固定点 + AGENTS.md 当 spec）
要查外部资料 → research
要改 AGENTS.md / 写 skill → writing-for-agents
要交接 → handoff / claude-handoff；要复盘 → retro
要发版 → pr（正文）+ bun run release；人工验收 → wizard / manual-acceptance
```

