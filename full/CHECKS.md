# Verification record · 验收记录

- [Structural verification](verification.json) checked 200,554 nodes in 20 packs, object hashes, target paths, final proof holes, acyclicity, missing parents, depth and totals. [Source audit](audit.txt) matched all 200,554 student recipes to the local inputs. Reinstalling from compressed transports into an empty directory reproduced all ZIP digests.
- All 130 target closures matched their recorded sizes. Their union covers the graph. 154,174 IDs occur in multiple closures. The maximum is 77. These counts include the goal itself. The two new goals intersect in 40,170 IDs.
- New pack provenance follows the upstream build receipt for openai/math 0364b3e06d, Lean 4.34.1, Mathlib d13f23b723b8a846827a245b89c10fc7d3f11612. That receipt records 3,593 modules, 55,980 resets, 721,304 links and a longest chain of 298. All three archive digests were checked against the receipt. Original receipts identify the following artifacts by SHA-256.

| Artifact | Digest |
|---|---|
| Student nodes | f49876335f04d06f42262a1b1fcdd627c1f3125495bbc79fbf2fe39e8a95d99d |
| Verified archive | e8b511c695d0ddea42a73c85d3bfe7076e0ff52e35cb83bcc6d13c9bd5963 |
| Evidence | 635e419cdbbb213d90a8f49503429c072b83e0a5fa5fc9da20fcb0a3d485e5c1 |

The two new goals and five exercise modes were exported. For G012, Lean 4.33.1 compiled the prerequisites locally. Replaying the reference proof of VariableBound.lemCutoff reported propext, Classical.choice and Quot.sound. The blank version additionally reported sorryAx. This release did not recompile every source project or grade independent agents.

已全量核对图、题包及来源，抽验 G012 的 Lean 正反例。F387 的制作验收沿用原始回执。未将占位编译、练习变体或原证重放计为独立解题。独立的训练分片和未取得最终回执的 NFB 候选不计入 Full。

The catalogue test checks the pinned 50-task table, 27 matching Core targets, 10 of those without an accepted Astra proof in either round, 130 Full goals and 3,231 non-empty pairwise intersections. A catalogue link is an overlap, not a Lean reference. See [the update workflow](../catalog/README.md).

The offline index test compares all 200,554 packed rows, statement excerpts and search labels with their source records. It recomputes reverse edges, checks every route layer and validates the 15-step G012 walkthrough in prerequisite order. The six-test suite passed. Browser checks covered default English, the Chinese entry, switching languages, the walkthrough, goal selection, search, target preview, comparisons and benchmark links to the graph.
