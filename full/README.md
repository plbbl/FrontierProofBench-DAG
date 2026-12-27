# Full v1.0.0

[128 targets and route sizes](targets.csv) · [Manifest](manifest.json) · [Checksums](SHA256SUMS)

Core is shared with the first release. Each additional pack stores only nodes newly introduced in manifest order. A task may depend on nodes from earlier packs. Across all versions, there are 118,636 declaration keys, 144,574 nodes and 4,317,575 prerequisite edges. Maximum depth is 110.

| Download | Added nodes | MiB |
| --- | ---: | ---: |
| Core.zip | 10,896 | 31.31 |
| Family384.store.zip.xz | 10,310 | 5.45 |
| Padic-Logarithms.store.zip.xz | 2,058 | 1.01 |
| Tensor-Six.store.zip.xz | 7,474 | 4.40 |
| OpenAI55-P1.store.zip.xz | 419 | 0.19 |
| OpenAI55-P2.store.zip.xz | 16 | 1.11 |
| OpenAI55-P3.store.zip.xz | 2,745 | 2.53 |
| OpenAI55-P4.store.zip.xz | 9,543 | 5.65 |
| OpenAI55-P5.store.zip.xz | 11,422 | 8.05 |
| Tensor-GHZ.store.zip.xz | 940 | 0.37 |
| Tensor-Pairing.store.zip.xz | 849 | 0.36 |
| Tensor-Periods.store.zip.xz | 627 | 0.36 |
| Tensor-Thermal.store.zip.xz | 533 | 0.33 |
| Tensor-FunctionField.store.zip.xz | 1,905 | 0.63 |
| Tensor-HeckeWeil.store.zip.xz | 1,057 | 0.47 |
| Tensor-BSD.store.zip.xz | 435 | 0.18 |
| ISP-Hilbert.store.zip.xz | 207 | 0.06 |
| FunctionFieldBSD-Tate.store.zip.xz | 34,220 | 32.64 |
| Sha-Finiteness.store.zip.xz | 48,918 | 39.83 |

Use the repository root for all commands. The Full draft requires write access. The downloader reuses verified archives and checks each new archive before installing it.

```sh
python3 scripts/fetch.py full
python3 dag.py --split full verify
python3 dag.py --split full search Solution.not_ISP
```

To inspect a result, copy its ID into the show, route or export command with the same split. Each record lists its source snapshot. The same name can have different dependencies in different versions.


## Example route

The 128 targets collectively reach every node in Full. Each row of targets.csv gives a node ID, declaration, number of reachable tasks including the goal, and source revision. Start with an invariant subspace problem from Anthropic.

```sh
python3 dag.py --split full route N-fb6bb54a66fa6845426d
python3 dag.py --split full export N-fb6bb54a66fa6845426d isp-exercise
```
