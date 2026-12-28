# FrontierProofBench-DAG

[English](README.md) · [31 道母题](core/README.md) · [数据结构](FORMAT.md) · [下载 Core](https://github.com/plbbl/FrontierProofBench-DAG/releases/tag/core-v1.0.0)

从一条 Lean 定理出发，沿证明依赖找到可以先做的小题，逐步回到原目标。Core 覆盖 31 道母题，其中 27 道来自 [FrontierProofBench-50](https://github.com/plbbl/FrontierProofBench-50)，另有 4 道来自历史版本的 Bridges，共 **10,896 个独立声明、70,588 条依赖边**。

| 方向 | 母题 | 声明数 |
| --- | --- | ---: |
| ERH | G013–G030 | 10,295 |
| ETH | G003、G012 | 146 |
| Zeta23 | G032–G034、G036、G037、G039、G040 | 430 |
| Bridges | G051–G054 | 25 |

## 如何把证明拆成练习

以 G030 为例。它的依赖路线覆盖 ERH 全部 **10,295 个声明**，最长依赖链包含 **64 个节点**。智能体可以先练习一条前置引理，再回到需要它的定理。

1. **提取依赖。** 在固定的项目版本内，追踪 Lean 证明项、定义体和类型中的常量引用。
2. **安排顺序。** 保留原始引用，把存在循环依赖的声明按强连通分量分组，再对各组做拓扑排序。
3. **导出练习。** 隐藏目标证明，保留前置接口。智能体只接收导出的练习目录，参考证明单独保存。

这套数据可用于课程学习、强化学习和自我博弈实验。`route` 展开依赖，`next` 找出可练习的节点，`export` 导出单题。最终验收时，仍需把证明放回原项目验证。

## 从 G012 开始

需要 Python 3.11 或更新版本，用有仓库访问权限的账户登录 GitHub CLI。

```sh
git clone https://github.com/plbbl/FrontierProofBench-DAG.git
cd FrontierProofBench-DAG
python3 scripts/fetch.py core
python3 dag.py verify
python3 dag.py route G012
python3 dag.py next G012
python3 dag.py export G012 exercise
```

`route` 按先修顺序列出整条路线。`next` 列出可以立即开始的题。把最后一条命令中的 G012 换成其中一个节点编号，就能单独导出那道题。每完成一题，把节点编号单独写一行到 done.txt，再运行 `python3 dag.py next G012 --done done.txt`。

用 elan 安装 Lean。进入导出的 G012 目录，运行以下命令，首次使用时需要下载依赖。

```sh
cd exercise
lake exe cache get
lake build +VariableBound.StepParity
```

在目标文件末尾把 `by sorry` 替换为证明。含占位符的题面编译通过只说明环境就绪。练习允许引用前置接口，正式判分需要回到原声明环境重放。

## 选择路线

G018 连同前置共 71 个节点。G030 的依赖覆盖 ERH 全部 10,295 个节点。Core 最长路径为 64 个节点。只把单题导出目录交给作答者。

```sh
python3 dag.py show G018
python3 dag.py route G030 > route.txt
python3 dag.py search insertWindow_eq
```

[来源与许可](NOTICE) · [校验值](core/SHA256SUMS)

## Full · 私有草稿

Full 包含 Core，共 19 个包，按仓库、模块和声明名去重得到 **118,636 个独立声明**。保留不同源码版本后有 144,574 个节点、4,317,575 条依赖边。[128 个目标](full/targets.csv) 的先修路线覆盖全部节点。[分包清单](full/README.md) 列出每个包新增的节点。首发版本为 Core，下载 Full 草稿需要仓库写权限。

```sh
python3 scripts/fetch.py full
python3 dag.py --split full verify
python3 dag.py --split full search finite_tateShafarevich
```
