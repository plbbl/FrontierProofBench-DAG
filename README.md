# FrontierProofBench · Full

[简体中文](README.zh-CN.md)　·　[Proof explorer](https://plbbl.github.io/FrontierProofBench-DAG/explorer/)　·　[Download Full v1.1.0](https://github.com/plbbl/FrontierProofBench-DAG/releases/download/full-v1.1.0/FrontierProofBench-Full-v1.1.0.zip)　·　[130 routes](full/targets.csv)　·　[Practice](practice/README.md)　·　[Attribution](NOTICE)

**AI discoveries fuel the next generation.**

Even leading mathematicians struggle to keep up with the depth and pace of discovery at OpenAI and Anthropic.

**Agents can learn from a proof one lemma at a time, even before humans grasp it in full. FrontierProofBench Full is an open-source collection of 200,554 runnable Lean training environments linked by proof dependencies.**

**Early training and testing revealed remarkable gains in the model’s mathematical reasoning.**

## COMING SOON · Training data & model weights

FrontierProofBench will continue turning mathematical advances from OpenAI, Anthropic and the community into training sandboxes for agents. Training data and model weights will be released openly in stages.

[Track sandbox progress](https://plbbl.github.io/FrontierProofBench-DAG/explorer/#coverage) · Search the [OpenAI Math main results](https://github.com/openai/math/blob/0364b3e06d1c3b91010358658966a9ae79491f15/lean/formalization.yaml), [Anthropic projects](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b) and community routes.

Tracing a single elliptic curve theorem back to the project’s library boundary yields **53,478 tasks**. An agent can start with the first lemma, revise its proof using Lean’s feedback and carry verified results forward.

## Today’s discovery. Tomorrow’s first lesson.

A theorem that took one mathematician a lifetime to prove can be the first line of someone else’s proof. Imagine an agent discovers a lemma. Once Lean checks the proof in the original project, the agent can use it to tackle a theorem that defeated it yesterday. Hide the proof, and that same discovery becomes a training task for the next round.

FrontierProofBench explores sustained recursive self-improvement (RSI). Agents learn from their discoveries, use what they learn to break new ground, and turn those advances into the next round of training.

Open **Training** in the explorer to walk all 15 tasks of G012. Two divisibility lemmas unlock `dvd_term`, which later contributes to `cutoff_one`. The walkthrough simulates proof acceptance. Run the exported projects to train and verify a real agent.

[![Open the bilingual proof explorer](explorer/cover-en.png)](https://plbbl.github.io/FrontierProofBench-DAG/explorer/)

**Offline explorer.** Open `explorer/index.html` in a modern browser. English is the default. No server, account or Lean installation required. Streams illustrate source groups. Each white-centered star represents a route. Thin rings mark Core. Hover to reveal connections between routes sharing a versioned node. Explore **3,231 overlapping pairs** or select a route to see its directed dependencies and Lean statements.

## Start at the summit. Then trace the route.

[FrontierProofBench-50](https://github.com/plbbl/FrontierProofBench-50) selects 50 challenging proof problems for a separate evaluation of frontier models. In [this evaluation](https://github.com/plbbl/FrontierProofBench-50/blob/686367dac1bc0f2db5bab0f8c1ea482e379a921e/results/tasks.md), GPT-6.3 Astra (max) solved 12 on its first attempt, another 22 on its second and left 16 unsolved. These results refer only to the benchmark inputs.

Select **030**. None of the six models solved it in that evaluation. Open its [Core route](core/README.md) to see **10,295 tasks** beneath the same goal. What happens if an agent can train on the prerequisites first? Of 27 benchmark problems with Core routes, Astra left 10 unsolved. The other 23 benchmark problems link directly to their original statements.

The [Core release](https://github.com/plbbl/FrontierProofBench-DAG/releases/tag/core-v1.0.0) covers 31 goals, 10,896 nodes and 70,588 edges. Full includes every Core node. See [catalogue updates](catalog/README.md) for snapshot refresh instructions.

## How much of the next proof have you already done?

Suppose an agent reconstructs the elliptic curve route. Now give it monodromy independence. Of the 42,672 tasks on that route, **40,170 already appeared in the first proof**. Just **2,502 tasks** are new. How many attempts could the agent save by carrying its checked lemmas forward?

Across Full, 154,174 versioned nodes occur on at least two routes. Overlap counts identical node IDs. Reusing a new proof still requires checking it in the original project under the same assumptions.

| Source | Goals | Distinct declarations | Versioned nodes | Prerequisite edges |
|---|---:|---:|---:|---:|
| OpenAI Math | 115 | 173,808 | 199,746 | 5,037,621 |
| Anthropic formal-math · ETH, Zeta23, ISP | 11 | 783 | 783 | 1,235 |
| Historical Bridges | 4 | 25 | 25 | 23 |
| **Full** | **130** | **174,616** | **200,554** | **5,038,879** |

Each distinct combination of repository, module and declaration name counts once. The longest chain spans **298 nodes**. The 130 routes together reach every node. Each project retains its source snapshot and toolchain.

## Try a 15-node proof

Unzip the [Full release bundle](https://github.com/plbbl/FrontierProofBench-DAG/releases/download/full-v1.1.0/FrontierProofBench-Full-v1.1.0.zip). If you cloned the repository instead, run `python3 scripts/fetch.py full` with GitHub CLI first. From the project root, run these commands with Python 3.11+. Installation checks and expands all 20 local archives. Allow 3.2 GB for the installed data.

```sh
python3 scripts/install.py
python3 dag.py --split full verify
python3 dag.py --split full route G012
python3 dag.py --split full next G012
python3 dag.py --split full export G012 exercise
```

G012 comes from Anthropic’s ETH project. It asks when truncating a weighted sum preserves its residue modulo a power of two. The last command exports the goal. To begin at a prerequisite, replace G012 with an ID from `next`. Record checked node IDs one per line in `done.txt` and run `python3 dag.py --split full next G012 --done done.txt`.

With elan installed, run these commands inside the exported project. Lake may fetch dependencies on first use.

```sh
cd exercise
lake exe cache get
lake build +VariableBound.StepParity
```

Give the solver only the exported directory. Replace the final `by sorry` with a proof. **A placeholder can compile.** Practice files may use axioms as prerequisite interfaces. To claim a reconstruction, check types, axioms and actual references with the original declarations, replace all required project proofs and rebuild the affected modules. Counts here measure the dataset. Independent solutions require separate evidence.

## Keep exploring

- **Three starting points** · G012 has 15 tasks. The invariant subspace problem has 205. G030 reaches all 10,295 Core ERH nodes.
- **Optional variants inspired by [Riemann-8K](https://arxiv.org/abs/2612.32252)** · [26,046 exercises](practice/README.md) map to 14,103 existing nodes. Try whole proofs, hints, repairs, continuations or intermediate lemmas.
- **Benchmark** · [FrontierProofBench-50](https://github.com/plbbl/FrontierProofBench-50) preserves the evaluation protocol and results. Full includes all 31 [Core](core/README.md) goals, with 27 from the current benchmark and four historical Bridges goals.
- **Reproducibility** · [Packs](full/README.md) · [Checks](full/CHECKS.md) · [Format and builds](FORMAT.md) · [Sources and licenses](NOTICE)

An independent FrontierProofBench project. Credit for the mathematics goes to the upstream authors. FrontierProofBench selects the tasks, assembles the graph and supplies the practice tools.
