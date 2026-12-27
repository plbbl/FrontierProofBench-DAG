# Full v1.0.0

[Manifest](manifest.json) · [Checksums](SHA256SUMS)

Core is shared with the first release. Each additional pack stores only nodes newly introduced in manifest order. A task may depend on nodes from earlier packs. Across all versions, there are 118,636 declaration keys, 144,574 nodes and 4,317,575 prerequisite edges. Maximum depth is 110.

| Pack | Added nodes | MiB |
| --- | ---: | ---: |
| Core.zip | 10,896 | 31.3 |
| Family384.zip | 10,310 | 29.8 |
| Padic-Logarithms.zip | 2,058 | 7.1 |
| Tensor-Six.zip | 7,474 | 25.6 |
| OpenAI55-P1.zip | 419 | 1.4 |
| OpenAI55-P2.zip | 16 | 2.2 |
| OpenAI55-P3.zip | 2,745 | 13.1 |
| OpenAI55-P4.zip | 9,543 | 44.1 |
| OpenAI55-P5.zip | 11,422 | 45.8 |
| Tensor-GHZ.zip | 940 | 3.5 |
| Tensor-Pairing.zip | 849 | 3.3 |
| Tensor-Periods.zip | 627 | 2.3 |
| Tensor-Thermal.zip | 533 | 2.1 |
| Tensor-FunctionField.zip | 1,905 | 5.5 |
| Tensor-HeckeWeil.zip | 1,057 | 3.3 |
| Tensor-BSD.zip | 435 | 1.7 |
| ISP-Hilbert.zip | 207 | 0.5 |
| FunctionFieldBSD-Tate.zip | 34,220 | 205.8 |
| Sha-Finiteness.zip | 48,918 | 320.0 |

Use the repository root for all commands. The Full draft requires write access. The downloader reuses verified archives and checks each new archive before installing it.

```sh
python3 scripts/fetch.py full
python3 dag.py --split full verify
python3 dag.py --split full search Solution.not_ISP
```

To inspect a result, copy its ID into the show, route or export command with the same split. Each record lists its source snapshot. The same name can have different dependencies in different versions.
