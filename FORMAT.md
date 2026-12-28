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

Full adds OpenAI math snapshots d8a83e95f2 and 25d68c071b and the Anthropic ISP-Hilbert project. The FunctionFieldBSD-Tate practice environment includes the source bundle's compatibility changes and ValuedFieldTheory material. Run the build and audit scripts again with `--full` and `--split full`, respectively, after preparing Core.

Full extension packs use XZ transport compression. The downloader checks the compressed file first, then decompresses to a ZIP and checks that ZIP before replacing a local copy. SHA256SUMS covers the downloads. The manifest records both hashes. Run `python3 scripts/compact.py` once after a fresh Full build to create the transport files.

Run `python3 scripts/index_targets.py PATH_TO_FPB_DAG` to regenerate the Full target list and verify the union of the 128 routes.
