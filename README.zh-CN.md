# FrontierProofBench · Full

[English](README.md)　·　[交互图](https://plbbl.github.io/FrontierProofBench-DAG/explorer/?zh)　·　[下载 Full v1.1.0](https://github.com/plbbl/FrontierProofBench-DAG/releases/download/full-v1.1.0/FrontierProofBench-Full-v1.1.0.zip)　·　[130 条路线](full/targets.csv)　·　[练习](practice/README.md)　·　[来源](NOTICE)

**让 AI 从发现中持续进化。**

OpenAI 和 Anthropic 的数学发现之深、涌现之快，连顶尖数学家也难以逐一消化。

**人类还在研读整篇证明时，Agent 已经可以沿着引理一步步学下去。开源项目 FrontierProofBench Full 沿真实证明依赖拆出 200,554 道题，每道题都是一个可运行的 Lean 训练环境。**

**早期训练与测试中，模型的数学推理能力取得了令人难以置信的提升。**

## COMING SOON · 训练数据与模型权重

FrontierProofBench 将持续把 OpenAI、Anthropic 和社区的数学成果转化为 Agent 训练沙箱，并陆续开源训练数据和模型权重。

[查看沙箱进度](https://plbbl.github.io/FrontierProofBench-DAG/explorer/?zh#coverage) · 检索 [OpenAI Math 主结果](https://github.com/openai/math/blob/0364b3e06d1c3b91010358658966a9ae79491f15/lean/formalization.yaml)、[Anthropic 项目](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b)与社区路线。

仅一条椭圆曲线定理，沿依赖追到选定的库边界，就展开出 **53,478 个任务**。Agent 可以从最底层的引理学起，读 Lean 的反馈，修改证明，再带着验过的结果向上走。

## 今天的发现，明天的起点。

人类数学就是这样生长的。一位数学家毕生的心血，可能只是下一代人证明里的第一行。想象一个 Agent 证明了一条新引理。Lean 在原工程中验过证明，Agent 就能用它去攻克昨天卡住的定理。把证明藏起来，这条引理又成了下一轮的训练题。

FrontierProofBench 探索的是持续的递归自我改进（RSI）。Agent 从自己的发现中学习，借此做出新的发现，再把这些成果带入下一轮训练。

打开「训练」，可以走完 G012 的 15 步。前两条整除引理解锁 `dvd_term`，后者又支撑 `cutoff_one`。网页模拟通过进度，真实训练和验收在导出的 Lean 工程里进行。

[![打开双语交互图](explorer/cover-zh.png)](https://plbbl.github.io/FrontierProofBench-DAG/explorer/?zh)

**离线浏览**　用新版浏览器打开 `explorer/zh.html`。无需服务器、账号或 Lean。首页光流按来源分组，每颗白心亮点是一条路线，细圈标出 Core。悬停时只连接共享同版本节点的路线，共有 **3,231 对**。悬停能看关联，点击可进入目录。下方的有向图可以查每条引理的真实前置和 Lean 题面。

## 先看终点，再走回第一步

[FrontierProofBench-50](https://github.com/plbbl/FrontierProofBench-50) 选出 50 道高难度证明题，单独评测前沿模型。每题两次机会。[这轮记录](https://github.com/plbbl/FrontierProofBench-50/blob/686367dac1bc0f2db5bab0f8c1ea482e379a921e/results/tasks.md)中，GPT-6.3 Astra (max) 首轮通过 12 题，次轮再通过 22 题，16 题两轮都没通过。统计只对应这版评测输入。

试试点 **030**。这道题在当轮六个模型中无人通过。点进 [Core](core/README.md)，同一目标展开为 **10,295 个任务**。从直接写出终点证明，到沿着前置一个个练回来，这是两种不同的实验。在能对应 Core 的 27 道榜单题中，Astra 有 10 题两轮未过。其余 23 道只链接评测原题。

[Core 首发版](https://github.com/plbbl/FrontierProofBench-DAG/releases/tag/core-v1.0.0) 覆盖 31 个目标、10,896 个节点和 70,588 条前置边。Full 完整包含 Core。[更新流程与来源](catalog/README.md) 记录如何根据新快照重建全景图。

## 学完一条路线，下一条还剩多少？

先看椭圆曲线黎曼假设，再看单值群独立性。后者有 42,672 个任务，其中 **40,170 个**在第一条路线里已经出现过。若第一条都已重建，第二条只多出 **2,502 个任务**。这正是可以拿来做实验的问题。给 Agent 带回已经验过的证明，能省下多少尝试？

整个 Full 里，有 154,174 个版本节点出现在至少两条路线中。共享按同一节点 ID 计算。实际能否复用新解，还要在相同前提和原工程中检查。

| 数学来源 | 目标 | 去重声明 | 版本节点 | 前置边 |
|---|---:|---:|---:|---:|
| OpenAI Math | 115 | 173,808 | 199,746 | 5,037,621 |
| Anthropic formal-math · ETH、Zeta23、ISP | 11 | 783 | 783 | 1,235 |
| 历史 Bridges | 4 | 25 | 25 | 23 |
| **Full** | **130** | **174,616** | **200,554** | **5,038,879** |

按仓库、模块和 Lean 声明名去重。最长依赖链含 **298** 个节点。130 个目标的前置并集覆盖全图。不同项目保留各自的源码和工具链，统一的是任务格式和操作方式。

## 第一次做题

解压[完整发布包](https://github.com/plbbl/FrontierProofBench-DAG/releases/download/full-v1.1.0/FrontierProofBench-Full-v1.1.0.zip)。若使用 Git 克隆，请先安装 GitHub CLI 并运行 `python3 scripts/fetch.py full`。在根目录用 Python 3.11 或更新版本运行。安装脚本在本地校验并展开 20 个包，预留约 3.2 GB。

```sh
python3 scripts/install.py
python3 dag.py --split full verify
python3 dag.py --split full route G012
python3 dag.py --split full next G012
python3 dag.py --split full export G012 exercise
```

G012 是 Anthropic ETH 中的一条 15 节点路线，研究截断加权和后，模 2 的幂的余数是否保持。最后一行直接导出终点。想从头做，把 G012 换成 `next` 列出的 ID。把通过验收的节点 ID 逐行存到 `done.txt`，再运行 `python3 dag.py --split full next G012 --done done.txt`。

安装 elan 后，在这道题的目录里执行以下命令。首次运行可能需要下载依赖。

```sh
cd exercise
lake exe cache get
lake build +VariableBound.StepParity
```

只把导出目录交给作答者。把最后的 `by sorry` 换成证明。**占位符也能编译**，练习可能用公理提供前置接口。完整重建需要换回原声明，检查类型、公理和实际引用，合并全部必要新证并重编受影响的模块。这里统计的都是制作规模，独立作答另记。

## 下一步可以去哪？

- **从短到长**　G012 的 15 个节点 → 不变子空间问题的 205 个节点 → G030 的 10,295 个节点。它们是三个独立示例。
- **可选练习，灵感来自 [Riemann-8K](https://arxiv.org/abs/2612.32252)**　[26,046 条练习](practice/README.md) 关联 14,103 个已有节点。整题、提示、修复、续证和中间引理分开记录。
- **回到评测**　[FrontierProofBench-50](https://github.com/plbbl/FrontierProofBench-50) 保留原题与成绩。Full 包含 [Core](core/README.md) 的 31 个入口，其中 27 个来自现榜，4 个来自历史 Bridges。路线数与榜单题数分别统计。
- **复核数据**　[包与版本](full/README.md) · [验收记录](full/CHECKS.md) · [格式与构建](FORMAT.md) · [署名与许可证](NOTICE)

本项目独立制作。上游机构和作者提供了原始数学材料，题目选取、依赖整理和练习工具由 FrontierProofBench 完成。
