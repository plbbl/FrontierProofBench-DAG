# Atlas inputs / 全景图更新

The graph and benchmark are separate snapshots. The atlas identifies the graph by the first ten hex digits of the Full manifest SHA-256. A score links to the original task at the exact benchmark commit. A Core badge requires both the task ID and matching declaration name.

1. Install the new versioned packs and regenerate full/targets.csv. Keep all original manifests and benchmark inputs. Check the expected release totals in tests/test_full.py against the new evidence before changing its frozen assertions.
2. Run `python3 scripts/refresh.py` from the root. This verifies recipes and graph order, refreshes the graph, overlaps, excerpts and cross-links, then runs the tests. Build in a staging directory. Replace the viewer as a whole after success.
3. Only when results change, run `python3 scripts/catalog.py --bench COMMIT` with a full 40-character FrontierProofBench-50 commit. This updates the benchmark input and rebuilds the catalogue. Check model labels and protocol against that snapshot. Ordinary refreshes read the pinned local record.
4. Review prose, screenshots and examples before release. No upload, background sync or publication runs as part of the build.

首页光流示意来源分组，每颗白心亮点对应一个目标。悬停时的无向连线表示两个闭包中至少有一个相同节点 ID。题目内部的有向边见下方证明图。图上不按同名、相似主题或同一机构添加引用。

benchmark.json records task, track, display name, first Astra acceptance and whether all six entries were blank in the [source table](https://github.com/plbbl/FrontierProofBench-50/blob/686367dac1bc0f2db5bab0f8c1ea482e379a921e/results/tasks.md). Other inventory counts in other.json come from the deduplicated Wave 2 pack index, snapshot a9d52cd52f, and are shown separately. They do not contribute nodes or edges to Full.

## Sandbox progress / 沙箱进度

The offline dashboard joins Full route names to the pinned [OpenAI Lean main results](https://github.com/openai/math/blob/0364b3e06d1c3b91010358658966a9ae79491f15/lean/formalization.yaml). Exact qualified names count once across revisions. This measures route availability, not equivalence of different versions, model performance, or coverage of papers. The [Anthropic snapshot](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b) counts project directories with one or more included routes. Community has no assumed denominator.

Full refreshes update route matches automatically. To update the upstream comparison set, save lean/formalization.yaml at a pinned openai/math commit and the GitHub contents API root directory JSON at a pinned anthropics/formal-math commit. Review new directories and track aliases in explorer/coverage.js. Run:

```sh
python3 scripts/coverage.py formalization.yaml "$OPENAI_SHA" anthropic-contents.json "$ANTHROPIC_SHA"
```

刷新 Full 后，页面会重新匹配现有清单。更新上游清单时，先固定两个版本，核对新增项目与路线别名，再运行上述命令。待接入仅表示 Full 内暂无对应路线。
