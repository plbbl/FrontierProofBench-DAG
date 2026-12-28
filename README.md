# FrontierProofBench-DAG

[简体中文](README.zh-CN.md) · [31 targets](core/README.md) · [Data format](FORMAT.md) · [Core release](https://github.com/plbbl/FrontierProofBench-DAG/releases/tag/core-v1.0.0)

Follow the prerequisites of a Lean theorem, export one exercise at a time, and work back to the original goal. Core connects 31 targets (27 from [FrontierProofBench-50](https://github.com/plbbl/FrontierProofBench-50) and 4 historical Bridges targets) to **10,896 declarations** through **70,588 dependencies**.

| Core track | Targets | Declarations |
| --- | ---: | ---: |
| ERH | G013–G030 | 10,295 |
| ETH | G003, G012 | 146 |
| Zeta23 | G032–G034, G036, G037, G039, G040 | 430 |
| Bridges | G051–G054 | 25 |

## How we turn proofs into exercises

Take G030. Its route spans all **10,295 ERH declarations**, with **64 nodes** on the longest chain. An agent can start with one prerequisite lemma and work back to the theorem that uses it.

1. **Trace dependencies.** At a fixed project revision, follow constant references in Lean proof terms, definition bodies and types.
2. **Order the work.** Preserve the original references, group cyclic dependencies into strongly connected components and sort the resulting graph topologically.
3. **Export an exercise.** Remove the target proof and preserve prerequisite interfaces. The solver sees only the exercise directory. Reference proofs stay separate.

We designed these routes for experiments in curriculum learning, reinforcement learning and self-play. Use `route` to list dependencies, `next` to find ready exercises and `export` to prepare one. Final verification requires replaying the proof in the original project.

## Start with G012

Use Python 3.11+ and GitHub CLI signed in to an account with repository access. No Python packages are required.

```sh
git clone https://github.com/plbbl/FrontierProofBench-DAG.git
cd FrontierProofBench-DAG
python3 scripts/fetch.py core
python3 dag.py verify
python3 dag.py route G012
python3 dag.py next G012
python3 dag.py export G012 exercise
```

The last command prints the target file and its Lake build command. To practice a prerequisite, replace G012 with an ID printed by `next`. Write completed node IDs one per line and run `python3 dag.py next G012 --done done.txt` to see the next available exercises.

For G012, install Lean via elan, then run these commands from the exported exercise. Lake may need to fetch dependencies on the first run.

```sh
cd exercise
lake exe cache get
lake build +VariableBound.StepParity
```

Replace the final `by sorry` in the target with a proof. A successful build with a placeholder only checks the setup. The practice files can use prerequisite interfaces. Independent proof grading requires replay against the original declarations.

## Explore

```sh
python3 dag.py search insertWindow_eq
python3 dag.py show G018
python3 dag.py route G030 > route.txt
python3 -m unittest discover -s tests
```

G018 has 71 nodes in its prerequisite closure. G030 reaches every ERH node. The longest chain in Core contains 64 nodes. Keep the archive and progress file with the teacher. Share only the exported directory with a solver.

[Sources and license](NOTICE) · [Core checksums](core/SHA256SUMS)

## Full · private draft

Full includes Core. The 19 packs contain **118,636 distinct declarations** across 144,574 versioned nodes and 4,317,575 dependency edges. The [128 goals](full/targets.csv) cover all nodes. See the [pack list](full/README.md). The first release is Core. Downloading the Full draft requires repository write access.

```sh
python3 scripts/fetch.py full
python3 dag.py --split full verify
python3 dag.py --split full search finite_tateShafarevich
```
