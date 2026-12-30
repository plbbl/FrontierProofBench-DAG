# Full · v1.1.0

[Explorer](https://plbbl.github.io/FrontierProofBench-DAG/explorer/) · [130 routes](targets.csv) · [Manifest](manifest.json) · [Checksums](SHA256SUMS) · [Checks](CHECKS.md)

Full contains Core and 19 extensions. The transport files total 196,375,196 bytes. Each pack adds nodes in manifest order and can reference earlier packs. A route includes its goal and all prerequisite branches. The archive count for a pack and the size of an individual route can differ.

本版保留原 19 包，新增第 20 包。表格统计按顺序新引入的版本节点，同一条路线可能跨包。请从项目根目录运行安装和校验命令。

```sh
python3 scripts/install.py
python3 dag.py --split full verify
python3 dag.py --split full route N-77e088beb2b21ae84964 > elliptic-rh.txt
python3 dag.py --split full next N-e7e8606438796ce980b0
```

| Route / 路线 | ID | Nodes |
|---|---|---:|
| ETH · 截断同余 | G012 | 15 |
| ISP · 不变子空间 | N-fb6bb54a66fa6845426d | 205 |
| ERH · Hecke L | G030 | 10,295 |
| Function field BSD · 函数域 | N-b02946dd0b80a2abdb3d | 34,168 |
| Monodromy independence · 单值群独立性 | N-e7e8606438796ce980b0 | 42,672 |
| Elliptic curve RH · 椭圆曲线黎曼假设 | N-77e088beb2b21ae84964 | 53,478 |

## Transport / 分包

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
| F387-Monodromy-EllipticRH.store.zip.xz | 55,980 | 52.34 |
