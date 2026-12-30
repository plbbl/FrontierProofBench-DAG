# Dataset format

Each split manifest fixes the archive names, byte sizes, SHA-256 values and counts. Each ZIP has three parts.

| Path | Contents |
| --- | --- |
| graph.jsonl | One UTF-8 JSON object per node, with id, track, repo, revision, module, name, parents and roots |
| tasks/ID.json | Target path, Lean flags and the mapping from relative file paths to SHA-256 digests |
| objects/SHA256 | Exact bytes of an input file shared by one or more exercises |

Parents point from a task to its direct prerequisites. A route is their transitive closure in topological order, including the selected task. Roots are G-number aliases from the 54-task benchmark. Module imports and library dependencies live in exercise files and are separate from graph edges.

The declaration key is (repository, module, Lean name). A revision is a source commit or a project snapshot digest for Bridges. For ETH, Zeta23 and Bridges the first matching route in ascending benchmark order supplies the exercise and its edges. All matching groups remain listed. ERH uses the original 0a7d702b snapshot. UID and source_id preserve upstream node identity when available. Export appends an attribution comment to Lean files after checking original bytes.

## Source material

- [OpenAI math](https://github.com/openai/math) including the [Core snapshot](https://github.com/openai/math/tree/0a7d702ba75db81ba09de7600adeefcd637588c1/lean)
- [Anthropic formal-math](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b) including ETH and Zeta23
- [Bridges modules](https://github.com/plbbl/FrontierProofBench-50/tree/v1.0.0/upstream/bridges)

## Validation

Run `python3 dag.py verify` to check archive digests, every referenced object, the target placeholder and its position, graph closure, acyclicity and totals. The tests cover the 31 benchmark aliases, their union, route ordering, exports and rejection of truncated archives.

Maintainers with the local FPB-DAG inputs can rebuild with `python3 scripts/build.py PATH_TO_FPB_DAG` and independently compare the result with `python3 scripts/audit.py PATH_TO_FPB_DAG`. The local inputs contain private teacher files. Only student exercises and their required dependencies are distributed.

Full adds OpenAI math snapshots d8a83e95f2, 25d68c071b and 0364b3e06d and the Anthropic ISP-Hilbert project. The FunctionFieldBSD-Tate practice environment includes the source bundle's compatibility changes and ValuedFieldTheory material. Run the build and audit scripts again with `--full` and `--split full`, respectively, after preparing Core.

Full extension packs use XZ transport compression. The offline installer checks the compressed file first, then decompresses to a ZIP and checks that ZIP before replacing a local copy. SHA256SUMS covers the downloads. The manifest records both hashes. Run `python3 scripts/compact.py` once after a fresh Full build to create the transport files.

Run `python3 scripts/index_targets.py PATH_TO_FPB_DAG` to regenerate the Full target list and verify the union of the 130 routes.

## Offline release

The archived metadata in history/full-v1-draft pins the earlier 19 packs. To reproduce this extension from those installed packs, run `python3 scripts/build.py PATH_TO_FPB_DAG --extension` followed by `python3 scripts/extend.py` and the target index command above. Keep build outputs separate from installed releases.

Regenerate the practice index with `python3 scripts/practice.py PATH_TO_FPB_DAG/riemann_problem_factory/all_exercises.jsonl`. Then run `python3 scripts/explorer.py` and `python3 scripts/snippets.py`. The viewer stores gzip-compressed JSON as local JavaScript for file URLs. Excerpts are bounded slices of student files ending at the proof hole. A long or unusual declaration can be truncated. Export for full context.

The release includes training material. Keep the viewer, archives, reference solutions and other practice variants outside any isolated evaluation environment. The graph is for scheduling and dependency analysis. Node counts are not claims of unique mathematical propositions or human difficulty.

## Browser runtime

Open explorer/index.html for English or explorer/zh.html for Chinese. Keep the explorer folder together. After building graph.js, catalog.js and statements.js, run `python3 scripts/fast.py`, or use the full refresh script. The two large graph and statement source files are retained for validation and rebuilds. The browser reads small local scripts under chunks/ instead. The active route stores node indices by depth. Each node block includes reverse references filtered in the viewer by the active route. Search runs in a separate worker, and comparisons read exact precomputed intersections. No server or external request is needed for these interactions.

The G012 training walkthrough is a prerequisite-first traversal. Clicking a step previews the state after the preceding steps. The walkthrough never writes a completion record. The next command accepts a teacher-maintained list of checked IDs, not grades from the viewer.
