let step = 0;
function renderWalk() {
  const n = walk.length,
    done = step === n,
    i = Math.min(step, n - 1),
    task = walk[i];
  const format = (list) => list.map((k) => walk[k].name).join(" · ");
  const ready = walk
    .map((_, j) => j)
    .filter((j) => j >= step && walk[j].requires.every((v) => v < step));
  const unlock = ready.filter((j) => walk[j].requires.includes(step - 1));
  const used = walk
    .map((_, j) => j)
    .filter((j) => walk[j].requires.includes(i));
  $("pathhead").replaceChildren(
    el("span", "ANTHROPIC / ETH  ·  G012 → lemCutoff", "label"),
    el(
      "span",
      step + " / " + n + tr("  步 · 演示", " steps · simulation"),
      "cap",
    ),
  );
  $("steps").replaceChildren(
    ...walk.map((x, j) => {
      let b = button(j < step ? "✓" : String(j + 1), () => {
        step = j;
        renderWalk();
      });
      b.className =
        j < step
          ? "passed"
          : j === step
            ? "here"
            : ready.includes(j)
              ? "available"
              : "";
      b.title = x.name;
      b.setAttribute("aria-label", j + 1 + " " + x.name);
      return b;
    }),
  );
  $("tasktitle").textContent = task.name;
  $("hole").textContent = task.target;
  $("takeout").textContent =
    "python3 dag.py --split full export " + task.uid + " G012-" + (i + 1);
  let status = $("progress");
  status.replaceChildren(
    el(
      "div",
      done
        ? tr("路线终点", "Route complete")
        : tr("当前可练 · ", "Ready now · ") + ready.length,
      "label",
    ),
  );
  if (done) {
    status.append(
      el("h3", tr("回到原定理", "Back to the theorem")),
      el(
        "p",
        tr(
          "15 个节点已走完。真正完成重建时，需要把新证明放回原工程，一起重编并复核引用。",
          "All 15 steps are shown. To verify a reconstruction, put the proofs back into the original project, rebuild and check the references.",
        ),
      ),
    );
  } else {
    status.append(
      el(
        "p",
        task.requires.length
          ? tr("用到前面的成果", "Uses earlier results")
          : tr("从这里可以直接开始", "No earlier task required"),
      ),
      el(
        "code",
        task.requires.length
          ? format(task.requires)
          : tr("已给定基础库与上下文", "Library and context supplied"),
      ),
    );
    if (unlock.length)
      status.append(
        el("p", tr("上一步刚解锁", "Just unlocked")),
        el("code", format(unlock)),
      );
    if (used.length)
      status.append(
        el("p", tr("后面谁会用它？", "Used later by")),
        el("code", format(used)),
      );
    else
      status.append(
        el("p", tr("这是 G012 的最终目标。", "This is the goal of G012.")),
      );
  }
  let prev = button(tr("← 上一步", "← Back"), () => {
    step--;
    renderWalk();
  });
  prev.disabled = !step;
  const next = button(
    done
      ? tr("重新演示 ↻", "Replay ↻")
      : tr("模拟通过，继续 →", "Simulate pass →"),
    () => {
      step = done ? 0 : step + 1;
      renderWalk();
    },
  );
  next.className = "primary";
  $("walkbuttons").replaceChildren(
    prev,
    next,
    button(tr("在证明图中查看 ↗", "View in graph ↗"), async () => {
      await navigate(R[byCore.get("G012")].idx, task.idx, false);
      $("atlas").scrollIntoView();
    }),
  );
}
