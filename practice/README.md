# Optional practice / 辅助练习

Inspired by [Riemann-8K](https://arxiv.org/abs/2612.32252), Full offers several exercise formats for selected nodes in the dependency graph.

受 Riemann-8K 启发，部分已有题目提供多种练习形式。图的前置关系来自 Lean 源工程，练习变式不增加节点或依赖边。

26,046 exercises on 14,103 existing Full nodes. The [manifest](manifest.json) pins both input and output. To browse all IDs, decompress exercises.jsonl.gz. Each JSON line links an exercise ID to its exact versioned node. From the project root, after installing Full, try one of the following.

解压 exercises.jsonl.gz 可查全部练习 ID。安装 Full 后，以下五条命令从同一个 Lean 声明导出不同练习。每次使用新目录。

```sh
python3 practice/export.py 01_tensor_core__120702__whole whole
python3 practice/export.py 01_tensor_core__120702__hinted hinted
python3 practice/export.py 01_tensor_core__120702__repair1 repair
python3 practice/export.py 01_tensor_core__120702__continuation continuation
python3 practice/export.py 01_tensor_core__120702__bridge bridge
```

| Mode | Count | Student input / 作答材料 |
|---|---:|---|
| Whole | 14,103 | Original task / 整题 |
| Hinted | 4,645 | Candidate lemmas including distractors / 需辨别的候选引理 |
| Repair | 2,568 | Faulty attempt and diagnostic / 错误代码和诊断 |
| Continuation | 2,820 | Checked prefix and tactic state / 证明前缀与当前目标 |
| Bridge | 1,910 | Prefix and state for a new intermediate claim / 自拟并证明中间引理 |

Read exercise.json alongside task.json. The project preserves the original hole. For continuation and bridge exercises, begin with the supplied header and prefix, retain the surrounding context and complete the proof. For a bridge, verify the continuation fails when the new claim is removed. The exporter provides student inputs only. Practice metadata and state probes do not certify complete solutions.

任务目录保留原题的缺口。续证与中间引理练习用 exercise.json 中的声明头及前缀接着写，保留上下文。中间引理需要检查移除后后续证明是否失败。导出工具提供训练输入，未附带内部远程判题服务。不同练法可共享同一父题，部分题有多份修复样例。
