const $ = (s) => document.getElementById(s),
  num = (n) => n.toLocaleString("en-US"),
  el = (tag, text = "", cls = "") => {
    let e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    return e;
  };
let en = !new URLSearchParams(location.search).has("zh"),
  tr = (a, b) => (en ? b : a);
let D,
  route,
  goal,
  current,
  children,
  back = [],
  pages = [0, 0],
  mode = 0;
const labels = [
  [
    "整题证明",
    "Whole proof",
    "只给声明和前置环境，独立写出证明。",
    "Write the proof with the statement and prerequisite context.",
    14103,
    "whole",
  ],
  [
    "引理提示",
    "Hints",
    "从候选引理中分辨哪些适用，再证明目标。",
    "Select useful lemmas from a list that includes distractors.",
    4645,
    "hinted",
  ],
  [
    "错误修复",
    "Repair",
    "读 Lean 诊断，定位出错的证明步骤，提交修正后的完整证明。",
    "Read the Lean diagnostic, find the faulty step and repair the proof.",
    2568,
    "repair1",
  ],
  [
    "接续证明",
    "Continuation",
    "从已检查的证明前缀和当前目标继续，补齐余下步骤。",
    "Continue from a checked proof prefix and its open goals.",
    2820,
    "continuation",
  ],
  [
    "补中间引理",
    "Bridge lemma",
    "提出并证明一个中间结论，再用它完成原证明。移除引理后，后续证明应当失败。",
    "State and prove an intermediate claim. Use it to finish the proof, then check that removing it breaks the continuation.",
    1910,
    "bridge",
  ],
];
function translate() {
  document.documentElement.lang = en ? "en" : "zh-CN";
  document.querySelectorAll("[data-en]").forEach((x) => {
    x.dataset.zh ??= x.innerHTML;
    x.innerHTML = en ? x.dataset.en : x.dataset.zh;
  });
  $("lang").textContent = en ? "中文" : "EN";
  $("readme").href = en ? "../README.md" : "../README.zh-CN.md";
  $("search").placeholder = tr(
    "搜索全部 " + num(catalog.stats.nodes) + " 个节点 · 名称或 ID",
    "Search " + num(catalog.stats.nodes) + " nodes by name or ID",
  );
  renderCatalog();
  renderCoverage();
  renderWalk();
  if (D) {
    show();
    compare();
    lesson(mode);
    if (!$("hits").hidden) search();
  }
}
$("lang").onclick = () => {
  en = !en;
  translate();
};
translate();
function fill() {
  for (let key of ["goals", "first", "second"]) {
    let s = $(key),
      v = s.value;
    s.replaceChildren();
    for (let [i, g, size] of G) {
      let { project, track, name: fullName } = R[goalIndex.get(i)],
        name = fullName.split(".").pop();
      let title =
        (g.match(/^G\d+$/) ? g + " · " : "") +
        project +
        " / " +
        name +
        " · " +
        num(size);
      let op = new Option(title, i);
      op.title = fullName + " · " + track;
      s.add(op);
    }
    if (v) s.value = v;
  }
}
function show() {
  let i = current,
    [id, name, parents, depth, t, ex] = D[i],
    kids = children.get(i) || [],
    [repo, rev, track] = T[t];
  $("return").disabled = !back.length;
  $("end").disabled = goal === i;
  $("meta").textContent =
    num(route.size) +
    tr(" 个路线节点", " nodes on route") +
    "   ·   " +
    tr("当前深度 ", "Depth ") +
    depth +
    "   ·   " +
    repo +
    " @ " +
    rev.slice(0, 10);
  let box = $("graph");
  box.replaceChildren();
  function column(arr, j, title) {
    let c = el("div", "", "col");
    c.append(el("span", title + "  " + num(arr.length), "cap"));
    let page = pages[j],
      limit = 5;
    for (let a of arr.slice(page * limit, (page + 1) * limit)) {
      let b = el("button", D[a][1].split(".").pop(), "node");
      b.title = D[a][1];
      b.onclick = () => visit(a);
      c.append(b);
    }
    if (arr.length > limit) {
      let line = el("div", "", "pages"),
        prev = el("button", "‹"),
        next = el("button", "›");
      prev.disabled = !page;
      next.disabled = (page + 1) * limit >= arr.length;
      prev.onclick = () => pageStep(j, -1);
      next.onclick = () => pageStep(j, 1);
      line.append(
        prev,
        el("span", page + 1 + " / " + Math.ceil(arr.length / limit)),
        next,
      );
      c.append(line);
    }
    if (!arr.length)
      c.append(
        el(
          "span",
          j
            ? tr("本路线终点", "Goal")
            : tr("可以从这里开始", "Ready to practise"),
          "cap",
        ),
      );
    box.append(c);
  }
  column(parents, 0, tr("直接前置", "Prerequisites"));
  let c = el("div", "", "col");
  c.append(
    el("span", tr("当前任务", "Current task"), "cap"),
    el("div", name.split(".").pop(), "node focus"),
  );
  box.append(c);
  column(kids, 1, tr("后续使用", "Used by"));
  let info = $("info");
  info.replaceChildren(el("div", name), preview(i));
  let act = el("div", "", "cmd"),
    cmd = el("code", "python3 dag.py --split full export " + id + " exercise"),
    copy = el("button", tr("复制命令", "Copy command"));
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(cmd.textContent);
      copy.textContent = "✓";
    } catch {
      let r = document.createRange();
      r.selectNodeContents(cmd);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      copy.textContent = tr("按 ⌘C / Ctrl+C", "Press ⌘C / Ctrl+C");
    }
  };
  act.append(cmd, copy);
  info.append(act);
  if (ex.length)
    info.append(
      el("div", tr("关联练习 · ", "Practice · ") + ex.join("   "), "note"),
    );
  links();
  overview();
}
function links() {
  let b = $("graph"),
    pos = b.getBoundingClientRect();
  if (!pos.width) return;
  b.querySelector("svg")?.remove();
  let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  b.prepend(svg);
  let vertical = innerWidth <= 760,
    cols = b.querySelectorAll(".col"),
    f = b.querySelector(".focus");
  for (let j of [0, 2])
    for (let n of cols[j].querySelectorAll(".node")) {
      let a = (j ? f : n).getBoundingClientRect(),
        d = (j ? n : f).getBoundingClientRect();
      let x = (vertical ? a.x + a.width / 2 : a.right) - pos.x,
        y = (vertical ? a.bottom : a.y + a.height / 2) - pos.y,
        u = (vertical ? d.x + d.width / 2 : d.left) - pos.x,
        v = (vertical ? d.top : d.y + d.height / 2) - pos.y;
      let path = document.createElementNS(svg.namespaceURI, "path"),
        mx = (x + u) / 2,
        my = (y + v) / 2;
      path.setAttribute(
        "d",
        "M" +
          x +
          " " +
          y +
          " C" +
          (vertical ? [x, my, u, my] : [mx, y, mx, v]).join(" ") +
          " " +
          u +
          " " +
          v,
      );
      path.setAttribute("stroke", j ? "#efbd79" : "#77dcb6");
      path.setAttribute("fill", "none");
      svg.append(path);
    }
}
new ResizeObserver(links).observe($("graph"));
$("search").oninput = () => {
  cancelSearch();
  delay = setTimeout(search, 45);
};
$("search").onfocus = () => {
  startSearch();
  search();
};
document.addEventListener("click", (e) => {
  if (!e.target.closest(".find")) {
    cancelSearch();
    $("hits").hidden = true;
  }
});
document.onkeydown = (e) => {
  if (e.key === "Escape") {
    cancelSearch();
    $("hits").hidden = true;
  }
};
$("goals").onchange = (e) => pick(+e.target.value);
$("return").onclick = () => visit(back.pop(), false);
$("end").onclick = () => visit(goal);
$("start").onclick = () => visit(routeMin);
function compare() {
  const ai = goalIndex.get(+$("first").value),
    bi = goalIndex.get(+$("second").value);
  const a = R[ai],
    b = R[bi],
    both = ai === bi ? a.size : (matches[ai].find(([j]) => j === bi)?.[1] ?? 0);
  let out = $("bars");
  out.replaceChildren();
  for (let [i, s] of [a, b].entries()) {
    let row = el("div", "", "strip"),
      common = el("div"),
      extra = el("b");
    common.style.width = (100 * both) / Math.max(a.size, b.size) + "%";
    extra.style.width =
      (100 * (s.size - both)) / Math.max(a.size, b.size) + "%";
    row.append(common, extra);
    out.append(
      el(
        "div",
        (i ? "B" : "A") +
          "  ·  " +
          num(s.size) +
          "   /   " +
          tr("独有 ", "unique ") +
          num(s.size - both),
      ),
      row,
    );
  }
  out.append(
    el("strong", num(both)),
    tr(" 个共享节点。第二条新增 ", " shared nodes. Route B adds "),
    el("strong", num(b.size - both)),
    tr(" 个任务。", " tasks."),
  );
}
$("first").onchange = $("second").onchange = compare;
function lesson(j) {
  mode = j;
  $("types").replaceChildren();
  labels.forEach((x, i) => {
    let b = el("button", x[+en], j === i ? "on" : "");
    b.append(el("span", num(x[4])));
    b.onclick = () => lesson(i);
    $("types").append(b);
  });
  $("kind").textContent = labels[j][+en];
  $("desc").textContent = labels[j][2 + Number(en)];
  $("sample").textContent =
    "python3 practice/export.py 01_tensor_core__120702__" +
    labels[j][5] +
    " exercise";
  $("view").onclick = () => jump(example);
}
async function init() {
  $("compare").hidden = false;
  fill();
  $("first").value = G[0][0];
  $("second").value = G[1][0];
  compare();
  lesson(0);
  await navigate(G.find((x) => x[1] === "G012")[0], initial, false);
}
init().catch((e) => {
  $("loading").hidden = false;
  $("loading").textContent =
    "Graph unavailable · 请用新版浏览器打开完整 explorer 目录 / " + e.message;
  console.error(e);
});

window.addEventListener("resize", () => {
  if (route) overview();
});
function preview(i) {
  const d = el("details"),
    label = el("summary", tr("展开 Lean 题面节选", "Preview the Lean target")),
    code = el("pre");
  d.append(label, code);
  d.ontoggle = async () => {
    if (!d.open) return;
    code.textContent = tr("正在打开本地题面…", "Opening local statements…");
    try {
      code.textContent = (await loadPiece("s" + Math.floor(i / block)))[
        i % block
      ];
    } catch {
      code.textContent = tr(
        "未找到题面，请使用下方命令导出。",
        "Use the export command below to open the target.",
      );
    }
  };
  return d;
}
